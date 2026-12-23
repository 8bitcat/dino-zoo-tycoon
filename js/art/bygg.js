// bygg.js – natur, butiker, service, parkens byggnader, jeepen och skräpet (omritade 23 dec 2026, Drömgården-stilen).
// Allt byggs av volymer i form.js: rundade trädkronor, takpannor i rader, plankor, murverk, tyg som veckar sig och glas.
// Foten står i nederkanten. Måtten (w, h, fw, fh, frames) är spelets gränssnitt (docs/GRAFIK.md, avsnitt B).
import { Pix, PAL, mul, mix, hash, cached, flipX } from './kit.js';
import { Form, ramp } from './form.js';
import { TRA, TRAL, STEN, STAL, REP, GULT, SVART, murverk, varn } from './mark.js';
import { dinoLiten } from './dinos.js';
import { HUD } from './folk.js';

const R = Math.round, h = hash, CREAM = 0xfff8ec, GU = PAL.gul, RO = PAL.rod, VA = PAL.vatten, GR = PAL.gras;
const LOV = [0xc4e872, 0x94cc52, 0x68a840, 0x478638, 0x306634, 0x24502e], GRAN = [0x90cc70, 0x5cac58, 0x3e8a4a, 0x2c6c40, 0x205238, 0x183e30], STAM = [0xd4a068, 0xac7444, 0x845434, 0x5e3a28, 0x42281e];
const PALMB = [0xd8f080, 0xa4d858, 0x6cb044, 0x46883a, 0x2e6834], KAKT = ramp(0x6cbc58, 5), PARK = [0xdcf488, 0xb0dc60, 0x80c04c, 0x5a9c40, 0x3e7a38, 0x2c5c30];
const ROTT = ramp(0xe4584a, 5), VITT = ramp(0xf8eedc, 5, { mid: 1, dark: 0.34, cool: 20 }), BLATT = ramp(0x4c8cdc, 5), GRONT = ramp(0x6cb848, 5), LILA = ramp(0xa070d0, 5), ORANGE = ramp(0xf08c38, 5), SKIFF = ramp(0x6488a4, 6, { mid: 2 }), MORK = ramp(0x584650, 5), BRUNT = ramp(0x8c5838, 5), HALM = ramp(0xe8c878, 5), GLAS = [0xf4feff, 0xcaf0f6, 0xa0dcec, 0x74bcd8, 0x4c94bc], VATT = [0xe4faff, VA[0], VA[1], VA[2], VA[3]], BEN = ramp(0xf0e2c4, 5, { dark: 0.4 }), SNO = [0xffffff, 0xfff8ec, 0xe2eaf4, 0xbccce0, 0x94a8c8], ROSA = ramp(0xff9cb8, 4), GRA = ramp(0xb0a898, 5), INNE = [0x7c5444, 0x5c3c38, 0x48302e, 0x3a2628];

/* ---------- material ---------- */
const lov = (s, a = 0.62) => (x, y) => (h(x >> 1, y >> 1, s) - 0.5) * a;
const planka = (b = 4, s = 0, lod = true) => (x, y) => { const u = lod ? x : y, v = lod ? y : x, i = Math.floor(u / b); return (((u % b) + b) % b === b - 1 ? -0.55 : 0) + (h(i, s, 7) - 0.5) * 0.24 + (h(u, v >> 2, s + 3) < 0.1 ? -0.2 : 0); };
// takpannor: rader om rh, varje panna b bred med rundad underkant
const pannor = (y0, rh = 4, b = 4) => (x, y) => { const j = Math.floor((y - y0) / rh), v = (y - y0) - j * rh, u = (((x + (j & 1) * (b >> 1)) % b) + b) % b; return (v === rh - 1 ? -0.5 : v === 0 ? 0.26 : 0) + (u === b - 1 ? -0.34 : 0) + (h(Math.floor((x + (j & 1) * (b >> 1)) / b), j, 11) - 0.5) * 0.3; };
const tak = (F, y, hh, tl, tr, bl, br, M, f) => { F.part(); F.poly([[tl, y], [tr, y], [br, y + hh], [bl, y + hh]], M, { l: 0.36, bev: 0.24, f: f || pannor(y) }); };
// randig markis med bågar i underkanten. Tyget är ljusast upptill
function markis(F, x, y, w, hh, c1, c2, b = 4) {
  F.part(); for (let i = 0; i < w; i++) { const n = Math.floor(i / b), u = i % b, M = n & 1 ? c2 : c1, len = hh - (u === 0 || u === b - 1 ? 1 : 0); for (let j = 0; j < len; j++) F.rect(x + i, y + j, 1, 1, M, { l: 0.74 - j / hh * 0.62 - (u === b - 1 ? 0.16 : 0) + (j === 0 ? 0.2 : 0) - (j >= len - 2 ? 0.2 : 0), bev: 0 }); } }
function fonster(F, x, y, w, hh, K, ljus) {
  F.part(); F.rect(x - 1, y - 1, w + 2, hh + 2, K, { bev: 0.3 }); F.part({ line: false, shadow: false }); F.rect(x, y, w, hh, ljus ? GULT : GLAS, { l: ljus ? 0.5 : 0.1, bev: 0, f: (a, b) => (b === y ? -0.5 : (a - x + b - y) % 7 < 2 ? 0.42 : 0) });
  if (w > 4) F.rect(x + (w >> 1), y, 1, hh, K, { bev: 0 }); F.part(); F.rect(x - 2, y + hh + 1, w + 4, 1, K, { l: 0.75, bev: 0 }); }
function dorr(F, x, y, w, hh, M, ram = TRA) { F.part(); F.rect(x - 1, y - 1, w + 2, hh + 1, ram, { bev: 0.25 }); F.part(); F.rect(x, y, w, hh, M, { bev: 0.3, f: planka(3, 2) }); F.px(x + w - 2, y + (hh >> 1), GU[0]); F.px(x + w - 2, y + (hh >> 1) + 1, GU[3]); }
const blomma = (F, x, y, c) => { F.pxs(c, x - 1, y, x + 1, y, x, y - 1); F.px(x, y + 1, mul(c, 0.8)); F.px(x, y, c === GU[1] ? RO[1] : GU[0]); };
const tuva = (F, x, y) => { F.part({ shadow: false }); for (const [d, t] of [[-2, 2], [0, 4], [2, 3]]) F.line(x, y, x + d, y - t, LOV, d > 0 ? -0.1 : 0.5); };
// små ägg till bon och kläckeri
const agg = (F, x, y, r, M, c) => { F.part(); F.ell(x, y, r, r * 1.32, M); if (c) for (const [a, b] of [[-0.4, -0.5], [0.5, 0], [-0.3, 0.6]]) F.px(x + a * r, y + b * r * 1.2, c); };
const AGG = ramp(0xfbecd0, 5, { mid: 1, dark: 0.4 });

// markskugga som bara läggs där inget är ritat
function skug(P, cx, cy, rx, ry, al = 0.26) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / (ry + 0.4)) ** 2 <= 1 && P.get(x, y) < 0) P.px(x, y, 0x1e1a14, al); }
// en Pix med en liten dinosaurie läggs in i formen
const klistra = (F, D, dx, dy) => { F.part(); for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) { const c = D.get(x, y); if (c >= 0) F.px(x + dx, y + dy, c); } };
const lager = (P, D, dx, dy) => { for (let y = 0; y < D.h; y++) for (let x = 0; x < D.w; x++) { const c = D.get(x, y); if (c >= 0) P.px(x + dx, y + dy, c); } };

/* ---------- kiosken: skylten är en stor figur på taket, så att man ser på håll vad som säljs ---------- */
const FIGUR = {
  fries(F) { F.part(); for (const [x, y, x1] of [[10, 9, 9], [13, 9, 12.6], [16, 9, 16], [19, 9, 19.6], [21.6, 9, 23]]) F.cap(x, y, x1, [3, 1, 2, 1, 4][R((x - 10) / 2.9)] ?? 2, 1.1, 1.1, GULT); for (const [x, y] of [[11.6, 4], [14.6, 3.4], [17.8, 4], [20.6, 3.6]]) { F.part({ shadow: false }); F.cap(x, 9, x, y, 0.9, 0.9, GULT, { dl: -0.2 }); }
    F.part(); F.poly([[8, 7], [24, 7], [22, 15], [10, 15]], ROTT, { l: 0.36, f: (x, y) => (y === 7 && x > 11 && x < 20 ? -9 : 0) }); F.part({ shadow: false }); F.ell(16, 11, 2.6, 2.4, VITT); F.px(15, 11, RO[1]); F.px(16, 10, RO[1]); F.px(17, 11, RO[1]); F.px(16, 12, RO[1]); },
  drink(F) { F.part(); F.cap(17, 5, 19.6, 0.6, 0.8, 0.8, ROTT); F.cap(19.6, 0.6, 22, 0.6, 0.8, 0.8, VITT); F.part(); F.poly([[10, 5], [22, 5], [20.6, 15], [11.4, 15]], ORANGE, { bev: 0, l: 0, f: (x) => 0.62 - Math.abs(x - 13.6) * 0.13 }); F.part(); F.rect(9, 3, 14, 3, VITT, { rund: 'y' }); F.part({ shadow: false }); F.ell(15.4, 10.4, 2.2, 2.6, GULT); F.px(15, 9, CREAM); },
  ice(F) { F.part(); F.poly([[11, 8], [21, 8], [17, 16], [15, 16]], ramp(0xe0a458, 5), { l: 0.3, f: (x, y) => ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0 ? -0.4 : 0.1) }); F.part(); F.ell(12.8, 7, 3.4, 3, ROSA); F.ell(19.2, 7, 3.4, 3, ramp(0xa8e8d0, 4)); F.part(); F.ell(16, 4, 3.8, 3.4, VITT); F.px(16, 0, RO[1]); F.px(17, 0, RO[2]); F.px(16, 1, RO[1]); F.pxs(RO[1], 14, 3); F.pxs(GU[1], 17, 4); F.pxs(0x5a90dc, 15, 5); },
  dino(F) { klistra(F, cached('fig:dino', () => dinoLiten('rex', 30, 22, 13, 18, 0.62, { mut: 'plysch', baby: true, anim: 'happy' })), 1, 0); },
  cocoa(F, f) { F.part(); F.ell(22, 9.4, 2.6, 2.8, ROTT); F.px(22, 9, MORK[4]); F.px(22, 10, MORK[4]); F.part(); F.rect(10, 5, 12, 10, ROTT, { rund: 'x' }); F.rect(10, 12, 12, 1, VITT, { rund: 'x' }); F.rect(10, 8, 12, 1, VITT, { rund: 'x' }); F.part(); F.ell(15.5, 5, 6, 1.7, BRUNT); F.part({ shadow: false }); F.ell(14, 4.4, 1.7, 1.2, VITT); F.ell(17.4, 4.6, 1.6, 1.1, VITT); F.pxs(0xf0e4d4, 13 + (f ? 1 : 0), 2, 13 + (f ? 0 : 1), 1, 18 - (f ? 1 : 0), 2, 18, 1); },
};
function kiosk(F, f, o) {
  const V = o.vagg; F.part(); F.rect(3, 23, 26, 21, V, { bev: 0.25, f: o.sten ? murverk(2, 4, 7) : planka(4, 1) });
  F.part({ shadow: false }); F.rect(3, 42, 26, 2, o.sockel || STEN, { l: 0.3 });
  F.part({ shadow: false }); F.rect(5, 24, 22, 11, INNE, { l: 0, bev: 0 });
  for (const [x0, n] of [[6, 0], [21, 3]]) { F.rect(x0, 29, 5, 1, V, { l: 0.2, bev: 0 }); for (let i = 0; i < 2; i++) { const M = o.varor[(i + n) % o.varor.length]; F.rect(x0 + i * 3, 26, 2, 3, M, { l: 0.4, bev: 0.3 }); } }
  // säljaren
  const H = HUD[o.vem], M = o.c1; F.part(); F.rect(12, 32, 8, 3, VITT, { l: 0.5 }); F.rect(15, 32, 2, 3, M, { l: 0.3, bev: 0 });
  F.part({ shadow: false }); F.rect(12, 26, 8, 7, H, { l: 0.35, bev: 0 }); F.rect(12, 28, 1, 3, H, { l: 0.8, bev: 0 }); F.rect(19, 27, 1, 5, H, { l: 0, bev: 0 }); F.rect(12, 25, 8, 3, M, { l: 0.45 }); F.rect(11, 27, 9, 1, M, { l: -0.1, bev: 0 });
  F.pxs(0x38202a, 14, 29, 14, 30, 17, 29, 17, 30); F.pxs(mix(H[1], 0xf06070, 0.5), 13, 31, 18, 31); F.pxs(H[3], 15, 31, 16, 31);
  // disken
  F.part(); F.rect(2, 34, 28, 3, o.disk || TRAL, { l: 0.55, bev: 0.3 }); if (o.pa) { F.part(); o.pa(F, f); } if (o.fram) { F.part({ shadow: false }); o.fram(F, f); }
  tak(F, 13, 6, 5, 27, 1, 31, o.tak, pannor(13, 3, 4)); markis(F, 1, 18, 30, 7, o.c1, o.c2, 5); if (o.pry) { F.part({ shadow: false }); o.pry(F, f); }
  F.part(); F.rect(11, 14, 2, 2, V); F.rect(19, 14, 2, 2, V); FIGUR[o.fig](F, f);
}

/* ---------- träd ---------- */
const stam = (F, x, G, top, r) => { F.part(); F.kedja([[x, G, r * 1.35], [x, G - 4, r], [x + 0.4, top, r * 0.85]], STAM, { f: (a, b) => (h(a, b >> 2, 3) - 0.5) * 0.55 }); F.cap(x, G, x - r * 1.9, G + 0.3, r * 0.7, 0.4, STAM); F.cap(x, G, x + r * 1.9, G + 0.3, r * 0.7, 0.4, STAM, { dl: -0.2 }); };
const krona = (F, B, M, s) => { for (const [x, y, r, dl = 0, ry = r * 0.88] of B) { F.part({ mjuk: true }); F.ell(x, y, r, ry, M, { f: lov(s), dl }); } };
// ormbunks- eller palmblad: mittnerv med flikar som hänger
function blad(F, x0, y0, x1, y1, lyft, M, fl, dl = 0) {
  F.part({ mjuk: true }); const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - lyft, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.4), s = Math.sign(x1 - x0) || 1;
  for (let i = 0; i <= n; i++) { const t = i / n, x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1, k = fl * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12)); if (i % 2 === 0) { F.line(x, y, x + s * 0.8, y + k, M, -0.05 + dl); F.line(x, y, x + s * 0.8, y - k * 0.5, M, 0.45 + dl); } F.line(x, y, x, y, M, 0.72 + dl); }
}

const OBJ = {
  // ---------- natur ----------
  tree_oak: { w: 32, h: 40, fw: 1, fh: 1, sk: [16, 38, 11, 2], rita(F) {
    stam(F, 16, 36, 24, 2.2); F.line(16, 27, 11, 22, STAM, 0.2); F.line(17, 27, 21, 22, STAM, -0.2);
    krona(F, [[8.4, 20, 6.6, -0.3], [23.6, 20.4, 6.4, -0.42], [16, 23, 7, -0.4], [9.4, 13.4, 6.8, 0], [22.4, 14, 6.6, -0.14], [16, 8.4, 7, 0.08], [15.6, 16.6, 6, 0]], LOV, 3);
    for (const [x, y] of [[8, 11], [14, 5], [21, 11], [13, 15], [6, 18]]) F.pxs(LOV[0], x, y, x + 1, y, x, y + 1); } },
  tree_conifer: { w: 26, h: 44, fw: 1, fh: 1, sk: [13, 42, 9, 2], rita(F) {
    F.part(); F.cap(13, 41, 13, 34, 2, 1.7, STAM);
    for (const [y, b, hh] of [[38, 11, 12], [30.5, 9.4, 11], [23, 7.6, 10.4], [15.6, 5.6, 10], [9, 3.6, 8]]) { F.part(); const P = [[13, y - hh]]; const n = R(b * 0.9); for (let i = 0; i <= n; i++) { const t = 1 - i / n * 2; P.push([13 + b * t, y - Math.abs(t) * 1.6 + (i & 1 ? 1.6 : -0.6)]); }
      F.poly(P, GRAN, { l: 0.3, bev: 0.16, f: (x, q) => 0.32 - (x - 13 + b) / (2 * b) * 0.85 - (q > y - 3 ? 0.28 : 0) + (h(x, q >> 1, 6) - 0.5) * 0.4 }); } } },
  tree_palm: { w: 36, h: 42, fw: 1, fh: 1, sk: [16, 40, 9, 2], rita(F) {
    F.part(); F.tube([[15, 39, 2.6], [15.6, 33, 2], [17.4, 24, 1.7], [20, 14, 1.6]], () => STAM, {}); for (let y = 37; y > 14; y -= 3) { const x = 15 + ((39 - y) / 25) ** 1.4 * 5; F.addLine(x - 2, y, x + 2, y + 0.6, -0.42); }
    const X = 20, Y = 13; blad(F, X, Y, X - 11, Y + 10, 7, PALMB, 3, -0.35); blad(F, X, Y, X + 10, Y + 10, 7, PALMB, 3, -0.45); blad(F, X, Y, X - 6, Y - 9, 3, PALMB, 3, -0.15); blad(F, X, Y, X + 7, Y - 9, 3, PALMB, 3, -0.25);
    blad(F, X, Y, X - 16, Y + 3, 9, PALMB, 3.6); blad(F, X, Y, X + 14, Y + 3, 9, PALMB, 3.6, -0.12);
    for (const [x, y] of [[-2.2, 2], [1.8, 2.4], [0, 3.6]]) { F.part(); F.ell(X + x, Y + y, 1.7, 1.7, BRUNT); } } },
  park_tree: { w: 28, h: 36, fw: 1, fh: 1, sk: [14, 34, 10, 2], rita(F) {
    stam(F, 14, 30, 20, 1.7); krona(F, [[8, 16, 5.6, -0.24], [20, 16.4, 5.4, -0.34], [14, 18.4, 6, -0.3], [9.4, 10.4, 5.6, 0], [18.6, 10.8, 5.6, -0.1], [14, 7, 5.6, 0.1], [14, 13, 5, 0]], PARK, 9);
    for (const [x, y] of [[8, 9], [13, 4], [18, 8], [11, 13], [21, 14], [15, 17], [6, 16], [16, 11]]) { F.pxs(0xff9cb8, x, y, x + 1, y); F.px(x, y - 1, 0xffe4ec); F.px(x + 1, y + 1, 0xe0708c); }
    F.part(); F.rect(6, 31, 16, 4, STEN, { bev: 0.2, f: murverk(0, 4, 5) }); F.part(); F.rect(5, 29, 18, 2, STEN, { l: 0.72, bev: 0.2 }); F.rect(9, 29, 10, 1, BRUNT, { l: 0, bev: 0 }); } },
  fern: { w: 24, h: 18, fw: 1, fh: 1, sk: [12, 16, 8, 1], rita(F) { const M = ramp(0x58b04c, 6, { mid: 2 }); for (const [dx, dy, l, dl] of [[-5, -9, 3, -0.3], [5, -9, 3, -0.4], [0, -11, 1, -0.2], [-10, -2, 7, 0], [10, -2, 7, -0.15], [-7, -6, 5, 0.1], [7, -6, 5, -0.05], [-5, 0, 5, 0.05], [5, 0, 5, -0.1]]) blad(F, 12, 14, 12 + dx, 14 + dy, l, M, 2, dl); } },
  bush: { w: 22, h: 17, fw: 1, fh: 1, sk: [11, 15, 9, 1], rita(F) { krona(F, [[5.6, 10.4, 4.4, -0.1], [16.4, 10.6, 4.4, -0.3], [11, 6.8, 5.4, 0.05], [11, 11, 5, -0.05, 3.8]], LOV, 21); for (const [x, y] of [[6, 8], [13, 5], [10, 11], [17, 11], [4, 12]]) { F.pxs(RO[1], x, y, x + 1, y); F.px(x, y - 1, RO[0]); F.px(x + 1, y + 1, RO[2]); } } },
  rock_small: { w: 18, h: 14, fw: 1, fh: 1, sk: [9, 12, 8, 1], rita(F) { F.part(); F.poly([[2, 12], [1, 8], [4, 3], [9, 2], [13, 5], [13, 12]], GRA, { bev: 0.2, l: 0.2, f: (x, y) => 0.36 - (x - 2) * 0.05 - (y - 2) * 0.06 + (x + y > 13 ? -0.3 : 0) }); F.part(); F.poly([[10, 12], [11, 8], [15, 8], [17, 12]], GRA, { l: 0.2 }); F.pxs(GR[1], 4, 3, 5, 3, 6, 2, 3, 4); F.pxs(GR[2], 5, 4, 3, 5); } },
  rock_big: { w: 36, h: 32, fw: 2, fh: 2, sk: [18, 29, 17, 2], rita(F) {
    const sten = (P, dl, k) => { F.part(); F.poly(P, GRA, { bev: 0.22, l: 0.2 + dl, f: (x, y) => (x + y * 0.8 > k ? -0.4 : (x * 0.9 - y) > k * 0.34 ? -0.12 : 0.22) + (h(x >> 1, y >> 1, 4) - 0.5) * 0.24 }); };
    sten([[14, 28], [15, 8], [20, 2], [27, 3], [33, 11], [34, 28]], 0, 38); sten([[2, 29], [1, 18], [6, 9], [13, 7], [18, 14], [19, 29]], 0.06, 27); sten([[12, 30], [14, 22], [20, 19], [28, 22], [30, 30]], 0.05, 42);
    F.addLine(23, 5, 22, 11, -0.7); F.addLine(22, 11, 25, 15, -0.7); F.addLine(8, 13, 10, 19, -0.7); for (const [x, y] of [[6, 9], [7, 8], [8, 8], [5, 10], [20, 3], [21, 2], [22, 2], [19, 4], [17, 21], [18, 20]]) { F.px(x, y, GR[1]); F.px(x, y + 1, GR[2]); } tuva(F, 32, 29); tuva(F, 3, 30); } },
  cactus: { w: 20, h: 28, fw: 1, fh: 1, sk: [10, 26, 7, 1], rita(F) {
    const rib = (x) => ((R(x) & 1) ? -0.16 : 0.06); F.part(); F.kedja([[10, 17, 1.8], [4, 17, 1.8], [3.6, 10, 1.7]], KAKT, { f: rib }); F.part(); F.kedja([[10, 20, 1.7], [16, 20, 1.7], [16.4, 13, 1.6]], KAKT, { f: rib, dl: -0.12 }); F.part(); F.cap(10, 25, 10, 5.4, 3.3, 3, KAKT, { f: rib });
    for (let y = 6; y < 24; y += 4) { F.px(8, y, CREAM); F.px(11, y + 2, CREAM); } F.px(3, 13, CREAM); F.px(16, 16, CREAM); F.part(); F.ell(10, 2.4, 2, 1.4, ROSA); F.px(10, 1, GU[0]); F.px(3, 7, 0xff9cb8); F.px(4, 7, 0xffd0dc); } },
  flowers: { w: 20, h: 16, fw: 1, fh: 1, sk: [10, 14, 9, 1], rita(F) {
    F.part(); F.ell(10, 11.4, 8.6, 3, LOV, { f: lov(4, 0.9), dl: -0.1 }); const C = [RO[1], CREAM, 0xb884dc, 0xff9cb8, GU[1], 0xf08c38];
    [[4, 7], [8, 4], [12.6, 5], [16, 8], [6, 10], [11, 9], [15, 11]].forEach(([x, y], i) => { F.line(x, y + 1, x, y + 3, LOV, -0.3); blomma(F, R(x), y, C[i % 6]); }); } },
  // ---------- i inhägnaden ----------
  trough: { w: 20, h: 16, fw: 1, fh: 1, frames: 3, sk: [10, 14, 9, 1], rita(F, f) {
    F.part(); F.rect(2, 11, 3, 3, TRA); F.rect(15, 11, 3, 3, TRA); F.part(); F.rect(2, 5, 16, 4, BRUNT, { l: -0.3, bev: 0 });
    if (f) { F.part({ shadow: false }); const t = f === 1 ? 5 : 3; F.ell(10, 7, 7.4, f === 1 ? 2.4 : 5, LOV, { f: lov(5, 0.9) }); for (const [x, y, c] of [[6, t + 1, RO[1]], [12, t, 0xf08c38], [9, t + 1, GU[1]], [14, t + 2, RO[1]]]) { F.pxs(c, x, y, x + 1, y, x, y + 1); F.px(x, y, mix(c, 0xffffff, 0.4)); F.px(x + 1, y + 1, mul(c, 0.7)); } }
    F.part(); F.rect(1, 7, 18, 5, TRA, { bev: 0.2, f: planka(3, 2, false) }); F.part(); F.rect(0, 6, 3, 7, TRAL, { rund: 'x' }); F.rect(17, 6, 3, 7, TRAL, { rund: 'x' }); } },
  nest: { w: 20, h: 16, fw: 1, fh: 1, frames: 2, sk: [10, 14, 9, 1], rita(F, f) {
    const kv = (x, y) => (h(R(x + y * 0.6), R(y), 7) - 0.5) * 1.1; F.part(); F.ell(10, 10, 9, 4.2, HALM, { f: kv, dl: -0.1 }); F.part({ shadow: false }); F.ell(10, 7.6, 6.6, 2.6, BRUNT, { flat: 1, dl: -0.75 });
    if (f) { agg(F, 6, 6.4, 2, AGG, 0x6cc05a); agg(F, 14, 6.4, 2, ramp(0xffe0d0, 5, { mid: 1 }), RO[1]); agg(F, 10, 6, 2.3, ramp(0xdcecff, 5, { mid: 1 }), 0x5a90dc); }
    F.part({ shadow: false }); for (let x = 2; x <= 18; x++) for (let y = 0; y < 3; y++) { const q = 9 + Math.sqrt(Math.max(0, 1 - ((x - 10) / 9) ** 2)) * 2.2 - y; if (h(x, y, 8) < 0.8) F.line(x, q, x + 1, q - (h(x, y, 9) < 0.5 ? 1 : 0), h(x, y, 5) < 0.5 ? HALM : TRA, h(x, y, 6) - 0.1); }
    F.line(1, 7, 4, 9, TRA, 0.4); F.line(19, 6, 16, 9, TRA, 0); } },
  // ---------- butiker ----------
  kiosk_snack: { w: 32, h: 46, fw: 2, fh: 2, sk: [16, 44, 16, 2], rita: (F, f) => kiosk(F, f, { vagg: TRAL, tak: ramp(0xc85040, 5), c1: ROTT, c2: VITT, fig: 'fries', vem: 0, varor: [ROTT, GULT, VITT],
    pa(F) { F.rect(5, 31, 4, 3, ROTT, { l: 0.4 }); F.pxs(GU[1], 5, 30, 7, 30, 8, 29, 6, 29); F.rect(23, 31, 2, 3, ROTT, { l: 0.3 }); F.rect(26, 31, 2, 3, GULT, { l: 0.3 }); F.px(23, 30, CREAM); F.px(26, 30, CREAM); },
    fram(F) { for (const x of [7, 15, 23]) { F.ell(x + 0.5, 39.4, 2.4, 1.7, VITT); F.pxs(GU[1], x, 39, x + 1, 39); F.px(x, 40, RO[1]); } } }) },
  kiosk_drink: { w: 32, h: 46, fw: 2, fh: 2, sk: [16, 44, 16, 2], rita: (F, f) => kiosk(F, f, { vagg: ramp(0x7c6460, 6, { mid: 2 }), sten: 1, sockel: MORK, tak: ramp(0x6c5458, 5), c1: ORANGE, c2: GULT, fig: 'drink', vem: 3, varor: [ORANGE, ROTT, GULT],
    pa(F) { for (const x of [5, 8, 24]) { F.rect(x, 31, 2, 3, ORANGE, { l: 0.5 }); F.px(x, 31, CREAM); F.px(x + 1, 31, CREAM); F.px(x + 1, 30, RO[1]); F.px(x + 1, 29, RO[1]); } },
    fram(F) { for (const p of [[5, 37, 7, 39], [7, 39, 6, 42], [14, 38, 16, 40], [16, 40, 15, 42], [22, 37, 24, 39], [24, 39, 23, 41], [24, 39, 27, 40]]) { F.line(...p, ORANGE, 0.6); F.px(p[0], p[1], GU[0]); } },
    pry(F) { for (const [x, n] of [[4, 2], [8, 3], [22, 3], [26, 4]]) for (let k = 0; k < n; k++) F.px(x + (k > 1 ? 1 : 0), 14 + k, k ? 0xff8a3c : GU[1]); } }) },
  kiosk_ice: { w: 32, h: 46, fw: 2, fh: 2, sk: [16, 44, 16, 2], rita: (F, f) => kiosk(F, f, { vagg: ramp(0xf0ead8, 6, { mid: 1, dark: 0.36 }), sockel: BLATT, disk: ramp(0xa8dcf0, 5), tak: ramp(0x88c8ec, 5), c1: BLATT, c2: VITT, fig: 'ice', vem: 1, varor: [ROSA, ramp(0xa8e8d0, 4), GULT],
    pa(F) { for (const [x, M] of [[5, ROSA], [9, ramp(0xa8e8d0, 4)], [25, GULT]]) { F.ell(x + 0.5, 30.6, 1.4, 1.3, M); F.px(x, 32, 0xe0a458); F.px(x + 1, 32, 0xb87838); F.px(x, 33, 0xb87838); } },
    fram(F) { for (const x of [7, 16, 25]) { for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [1, -1], [-1, 1]]) F.px(x + a, 39 + b, 0x7cbce8); F.px(x, 39, 0x4c8cdc); } } }) },
  kiosk_gift: { w: 32, h: 46, fw: 2, fh: 2, sk: [16, 44, 16, 2], rita: (F, f) => kiosk(F, f, { vagg: ramp(0xb488dc, 6, { mid: 2 }), tak: GRONT, c1: GRONT, c2: VITT, fig: 'dino', vem: 2, varor: [GRONT, ROTT, BLATT, GULT],
    pa(F) { for (const [x, c, d] of [[5, 0x6cc05a, 0x3f8438], [23, 0xf08c4c, 0xb85a28]]) { F.pxs(c, x + 2, 31, x + 3, 31, x + 3, 32, x + 2, 32, x + 1, 33, x + 2, 33, x, 32, x + 3, 33, x + 4, 31); F.pxs(d, x + 1, 32, x, 33); F.px(x + 3, 30, c); F.px(x + 2, 30, c); F.px(x + 3, 31, 0x38202a); } },
    fram(F) { F.rect(12, 37, 8, 6, VITT, { l: 0.5 }); F.pxs(0x6cc05a, 15, 38, 16, 38, 14, 40, 15, 40, 16, 40, 15, 39, 16, 39, 13, 39, 17, 39); F.pxs(0x3f8438, 14, 41, 16, 41); for (const x of [6, 25]) { F.rect(x - 1, 39, 3, 3, x < 9 ? ROTT : BLATT, { l: 0.3 }); F.px(x, 39, GU[0]); F.px(x, 40, GU[0]); F.px(x, 41, GU[0]); } } }) },
  kiosk_xmas: { w: 32, h: 46, fw: 2, fh: 2, frames: 2, sk: [16, 44, 16, 2], rita: (F, f) => { kiosk(F, f, { vagg: ramp(0xb84c40, 6, { mid: 2 }), tak: SNO, c1: ROTT, c2: VITT, fig: 'cocoa', vem: 0, varor: [ROTT, VITT, GRONT],
    pa(F, f) { for (const [x, M] of [[5, ROTT], [9, VITT], [22, GRONT]]) { F.rect(x, 31, 3, 3, M, { l: 0.4 }); F.px(x + (f ? 1 : 0), 29, 0xf0e4d4); F.px(x + (f ? 0 : 1), 28, 0xf0e4d4); } },
    fram(F) { for (const x of [7, 14, 21]) { F.ell(x + 0.5, 39.4, 1.8, 2.4, BRUNT); F.pxs(CREAM, x, 38, x + 1, 38, x, 40, x + 1, 40); } },
    pry(F, f) { F.rect(3, 13, 26, 1, SNO, { l: 1, bev: 0 }); const L = [GU[0], RO[0], 0x8fe07a, 0xb8d8ff]; for (let i = 0; i < 10; i++) { const on = (i + f) % 2 === 0; F.px(2 + i * 3, 25 + (i & 1), on ? L[i % 4] : mul(L[i % 4], 0.68)); } } });
    F.part(); for (const [y, b] of [[43, 4], [39, 3.4], [35.6, 2.6]]) { F.part(); F.poly([[28, y - 6], [28 + b, y], [28 - b, y]], GRAN, { l: 0.3, f: (x) => (28 - x) * 0.09 }); } F.pxs(GU[0], 28, 29, 27, 30, 28, 30, 29, 30, 28, 31); F.pxs(f ? RO[0] : RO[1], 27, 35, 30, 41); F.pxs(f ? 0x5a90dc : 0xb8d8ff, 29, 38, 26, 42); F.px(28, 33, GU[1]); } },
  // ---------- för gästerna ----------
  bin: { w: 12, h: 17, fw: 1, fh: 1, sk: [6, 15, 5, 1], rita(F) { F.part(); F.poly([[1, 5], [11, 5], [10, 15], [2, 15]], GRONT, { bev: 0, l: 0, f: (x) => 0.7 - Math.abs(x - 3.4) * 0.17 }); F.addLine(3, 6, 3, 14, -0.3); F.addLine(6, 6, 6, 14, -0.3); F.addLine(9, 6, 9, 14, -0.3); F.part(); F.rect(3, 8, 6, 4, VITT, { l: 0.5 }); F.pxs(0x4a9450, 5, 9, 6, 9, 4, 10, 7, 10, 5, 10, 6, 10); F.part(); F.ell(5.5, 4, 5, 2.2, ramp(0x4c8c3c, 5)); F.rect(4, 1, 4, 1, STAL, { l: 0.5, bev: 0 }); F.rect(3, 4, 6, 1, INNE, { l: -0.4, bev: 0 }); } },
  bench: { w: 22, h: 16, fw: 1, fh: 1, sk: [11, 14, 10, 1], rita(F) { F.part(); for (const x of [2, 17]) { F.rect(x, 3, 3, 11, MORK, { rund: 'x' }); } for (const [y, l] of [[2, 0.4], [5, 0.3]]) { F.part(); F.rect(1, y, 20, 3, TRAL, { l, bev: 0.3, f: planka(9, y) }); } F.part(); F.rect(0, 9, 22, 2, TRAL, { l: 0.72, bev: 0.2 }); F.rect(0, 11, 22, 1, TRA, { l: 0, bev: 0 }); } },
  bench_roof: { w: 24, h: 36, fw: 1, fh: 1, sk: [12, 34, 11, 1], rita(F) { for (const x of [3, 18]) { F.part(); F.rect(x, 8, 3, 26, TRA, { rund: 'x' }); } for (const y of [21, 24]) { F.part(); F.rect(3, y, 18, 3, TRAL, { l: 0.35, f: planka(8, y) }); } F.part(); F.rect(2, 28, 20, 2, TRAL, { l: 0.72, bev: 0.2 }); F.rect(2, 30, 20, 1, TRA, { l: 0, bev: 0 }); tak(F, 1, 9, 5, 19, 0, 24, ROTT, pannor(1, 3, 4)); F.part({ shadow: false }); F.rect(5, 0, 14, 2, ROTT, { l: 0.7 }); F.line(6, 12, 9, 10, TRA, 0.3); F.line(17, 12, 14, 10, TRA, 0); } },
  toilet: { w: 34, h: 42, fw: 2, fh: 2, sk: [17, 40, 17, 2], rita(F) {
    F.part(); F.rect(23, 1, 4, 9, STEN, { f: murverk(0, 3, 4) }); F.part(); F.rect(3, 19, 28, 21, VITT, { l: 0.6, bev: 0.25, f: planka(5, 3) }); F.part({ shadow: false }); F.rect(3, 37, 28, 3, STEN, { f: murverk(0, 3, 6) });
    for (const [x, M, kj] of [[6, BLATT, 0], [19, ROTT, 1]]) { dorr(F, x, 23, 9, 15, M, VITT); F.part({ shadow: false }); const c = x + 4; F.pxs(CREAM, c, 25, c + 1, 25, c, 26, c + 1, 26); if (kj) { F.pxs(CREAM, c, 28, c + 1, 28, c - 1, 29, c, 29, c + 1, 29, c + 2, 29, c - 1, 30, c, 30, c + 1, 30, c + 2, 30, c, 31, c + 1, 31, c, 32, c + 1, 32); } else F.pxs(CREAM, c - 1, 28, c, 28, c + 1, 28, c + 2, 28, c - 1, 29, c, 29, c + 1, 29, c + 2, 29, c, 30, c + 1, 30, c, 31, c + 1, 31, c, 32, c + 1, 32); }
    tak(F, 7, 14, 9, 25, 1, 33, SKIFF); F.part({ shadow: false }); F.rect(8, 6, 18, 2, SKIFF, { l: 0.75 }); F.part(); F.rect(1, 20, 32, 1, VITT, { l: 0.6, bev: 0 }); } },
  lamp: { w: 12, h: 30, fw: 1, fh: 1, sk: [6, 28, 5, 1], rita(F) { F.part(); F.rect(5, 9, 2, 17, MORK, { rund: 'x' }); F.part(); F.rect(4, 15, 4, 2, MORK, { rund: 'y' }); F.part(); F.rect(3, 26, 6, 2, MORK, { l: 0.4 }); F.part(); F.poly([[2, 3], [10, 3], [9, 10], [3, 10]], GULT, { l: 0.6, f: (x, y) => (x < 5 ? 0.4 : x > 7 ? -0.25 : 0.1) }); F.px(4, 5, 0xfffbe0); F.px(4, 6, 0xfffbe0); F.part({ shadow: false }); F.rect(3, 9, 6, 1, MORK, { l: 0.3, bev: 0 }); F.rect(1, 2, 10, 1, MORK, { l: 0.2, bev: 0 }); F.rect(2, 1, 8, 1, MORK, { l: 0.6, bev: 0 }); F.rect(5, 0, 2, 1, MORK, { l: 0.6, bev: 0 }); } },
  // läktaren vid lagunen: tre bänkrader som stiger bakåt, färgade stolar, randigt tak och en vimpel
  stand: { w: 48, h: 48, fw: 3, fh: 2, frames: 2, sk: [24, 46, 24, 2], rita(F, f) {
    for (const x of [3, 42]) { F.part(); F.rect(x, 10, 3, 34, TRA, { rund: 'x' }); } F.part(); F.rect(2, 41, 44, 5, STEN, { f: murverk(0, 5, 7) });
    for (let i = 0; i < 3; i++) { const y = 18 + i * 8, x0 = 6 - i * 2, b = 48 - 2 * x0; F.part(); F.rect(x0, y + 3, b, 6, TRA, { f: planka(6, i) }); for (let x = x0 + 2, n = 0; x + 4 <= x0 + b - 1; x += 5, n++) { F.part({ shadow: false }); F.rect(x, y - 3, 4, 4, [BLATT, ROTT, GULT][(n + i) % 3], { l: 0.4, bev: 0.35 }); } F.part(); F.rect(x0 - 1, y + 1, b + 2, 2, TRAL, { l: 0.7, bev: 0.2 }); }
    markis(F, 0, 4, 48, 8, BLATT, VITT, 6); F.part(); F.rect(1, 3, 46, 2, TRA, { l: 0.5 }); F.part(); F.rect(23, 0, 1, 4, TRA, { bev: 0 }); for (let i = 0; i < 6; i++) F.rect(24 + i, R(i * 0.3) + ((i + f * 2) % 4 > 1 ? 1 : 0), 1, Math.max(1, 3 - (i >> 1)), ROTT, { l: 0.5, bev: 0 }); } },
  fountain: { w: 36, h: 40, fw: 2, fh: 2, frames: 4, sk: [18, 37, 18, 2], rita(F, f) {
    F.part(); F.ell(18, 31, 17, 7, STEN, { flat: 0.7, f: murverk(0, 4, 6), dl: -0.2 }); F.part(); F.ell(18, 27, 17, 7.4, STEN, { flat: 1, dl: 0.2 }); F.part({ shadow: false }); F.ell(18, 27, 14, 5.4, VATT, { flat: 1, dl: -0.35, f: (x, y) => ((x + y * 3 + f * 3) % 12 < 3 && y % 2 ? 0.6 : y < 24 ? -0.35 : 0) });
    F.part(); F.rect(15, 15, 6, 12, STEN, { rund: 'x' }); F.part(); F.rect(13, 25, 10, 3, STEN, { rund: 'x' }); F.part(); F.ell(18, 16.6, 8.4, 3.2, STEN, { flat: 0.3 }); F.part({ shadow: false }); F.ell(18, 15, 8.6, 2.4, STEN, { flat: 1, dl: 0.35 }); F.ell(18, 15, 6.6, 1.5, VATT, { flat: 1, dl: -0.1 });
    agg(F, 18, 9.4, 3.5, AGG); F.part({ shadow: false, line: false }); for (const [x, y] of [[16, 7], [20, 9], [17, 12], [19, 6]]) F.pxs(0x6cc05a, x, y, x + 1, y);
    F.part({ shadow: false, line: false }); for (const s of [-1, 1]) for (const k of [0.3, 0.62]) for (let y = 14; y <= 26; y++) { const x = 18 + s * (7 + Math.sqrt(y - 13) * k * 3.2); if ((y * 2 + f * 3 + (k > 0.5 ? 3 : 0)) % 7 < 4) F.px(x, y, (y + f) % 3 ? VA[0] : 0xffffff); }
    for (const x of [6, 11, 25, 30]) { const o = (f + x) & 1; F.pxs(0xffffff, x - o, 26, x + o, 26, x, 25 + o); } F.pxs(0xffffff, 18, 4 - (f & 1), 16, 4 + (f & 1), 20, 4 + ((f + 1) & 1)); } },
  statue: { w: 36, h: 48, fw: 2, fh: 2, sk: [18, 46, 17, 2], rita(F) {
    sockel(F, STEN); F.part({ shadow: false }); F.rect(12, 38, 12, 4, GULT, { l: 0.35 }); F.line(14, 40, 21, 40, GULT, -0.5); F.pxs(GR[1], 6, 32, 7, 32, 6, 33, 28, 44, 29, 44); F.pxs(GR[3], 7, 33, 29, 45); },
    over(P) { lager(P, cached('staty', () => { const D = dinoLiten('rex', 40, 32, 17, 31, 0.47, { mut: 'sten', anim: 'roar' }); D.kontur(); return D; }), 0, 0); } },
  // guldstatyns sockel: bysten av arten ritas ovanpå i render.js
  statue_gold: { w: 36, h: 48, fw: 2, fh: 2, frames: 4, sk: [18, 46, 17, 2], rita(F, f) { sockel(F, GULT); F.part({ shadow: false }); F.rect(11, 38, 14, 4, VITT, { l: 0.4 }); F.line(13, 40, 22, 40, GULT, 0); F.part({ shadow: false }); for (const [x, y, k] of [[4, 13, 0], [31, 19, 1], [5, 26, 2], [30, 6, 3]]) if (f === k) { F.px(x, y, 0xffffff); F.pxs(GU[0], x - 1, y, x + 1, y, x, y - 1, x, y + 1); } } },
  // safaristationen: halmtäckt biljettkur på ett trädäck, skylt med jeep och randig bom
  safari: { w: 48, h: 44, fw: 3, fh: 2, frames: 2, sk: [24, 42, 24, 2], rita(F, f) {
    F.part(); F.rect(1, 35, 46, 6, TRA, { f: planka(6, 1) }); F.part(); F.rect(0, 33, 48, 3, TRAL, { l: 0.6, bev: 0.25, f: (x) => (x % 6 === 5 ? -0.4 : 0) });
    F.part(); F.rect(5, 18, 20, 16, TRA, { f: planka(4, 5, false) }); for (const x of [4, 23]) { F.part(); F.rect(x, 17, 3, 17, TRAL, { rund: 'x' }); } F.part({ shadow: false }); F.rect(8, 20, 14, 8, INNE, { l: 0, bev: 0 });
    const H = HUD[0]; F.part({ shadow: false }); F.rect(11, 22, 8, 5, H, { l: 0.35, bev: 0 }); F.rect(12, 19, 6, 2, HALM, { l: 0.5 }); F.rect(10, 21, 10, 1, HALM, { l: 0.1, bev: 0 }); F.pxs(0x38202a, 13, 23, 13, 24, 16, 23, 16, 24); F.rect(11, 26, 8, 2, GRONT, { l: 0.3, bev: 0 }); F.part(); F.rect(6, 28, 18, 2, TRAL, { l: 0.7 });
    F.part(); F.poly([[12, 3], [18, 3], [30, 19], [0, 19]], HALM, { l: 0.3, bev: 0.2, f: (x, y) => ((y - 3) % 5 === 4 ? -0.4 : 0) + (h(x + R((x - 15) * (19 - y) / 22), y >> 2, 4) - 0.5) * 0.8 }); F.part({ shadow: false }); F.ell(14.5, 3, 3.4, 1.8, HALM);
    for (const x of [32, 41]) { F.part(); F.rect(x, 14, 2, 20, TRA, { rund: 'x' }); } F.part(); F.rect(29, 6, 18, 11, GULT, { l: 0.4, bev: 0.35 }); F.part({ shadow: false }); F.rect(32, 11, 12, 2, GRONT, { l: 0.3 }); F.rect(34, 8, 7, 3, GRONT, { l: 0.5 }); F.rect(35, 9, 2, 1, VATT, { bev: 0 }); F.rect(38, 9, 2, 1, VATT, { bev: 0 }); F.ell(34.5, 13.4, 1.3, 1.3, MORK); F.ell(41, 13.4, 1.3, 1.3, MORK);
    F.part(); F.rect(43, 23, 4, 11, STEN, { l: 0.3 }); F.part(); for (let x = 27; x < 45; x++) { const y = 25 - (f && x < 35 ? 1 : 0); F.rect(x, y, 1, 3, (x >> 1) % 3 ? ROTT : VITT, { l: 0.4, bev: 0.3 }); } } },
  // ---------- parkens kärna ----------
  gate: { w: 56, h: 60, fw: 3, fh: 2, frames: 2, sk: null, rita(F, f) {
    for (const [x, M] of [[8, ROTT], [47, GULT]]) { F.part(); F.rect(x, 1, 1, 20, TRA, { bev: 0 }); F.px(x, 0, GU[0]); F.part({ shadow: false }); const s = x < 20 ? 1 : 1; for (let i = 0; i < 8; i++) F.rect(x + s * (1 + i), 2 + (((i >> 1) + f) & 1) + (i >> 2), 1, 6 - (i >> 1), M, { l: 0.5 - (((i >> 1) + f) & 1) * 0.35, bev: 0 }); }
    // pelarna i natursten
    for (const x of [3, 41]) { F.part(); F.rect(x, 27, 12, 31, STEN, { bev: 0.3, f: murverk(x === 3 ? 1 : 3, 5, 7) }); F.part(); F.rect(x - 1, 55, 14, 3, STEN, { l: 0.35 }); F.part(); F.rect(x - 1, 24, 14, 4, STEN, { l: 0.65, bev: 0.25 });
      F.part(); F.ell(x + 5.5, 40, 4, 4, BEN); for (let i = 0; i < 22; i++) { const a = i * 0.5, q = 3.4 - i * 0.15; F.add(x + 5.5 + Math.cos(a) * q, 40 + Math.sin(a) * q, -0.75); } tuva(F, x + 1, 57); tuva(F, x + 11, 57); }
    // valvet: en stock med rep som bär parkens skylt
    F.part(); F.tube([[1, 24, 2.6], [14, 17.6, 2.8], [28, 15.6, 3], [42, 17.6, 2.8], [55, 24, 2.6]], () => TRA); for (const x of [7, 14, 41, 48]) { const y = 15.6 + ((x - 28) / 27) ** 2 * 8.4; for (const d of [0, 2]) F.line(x + d, y - 2.6, x + d, y + 2.6, REP, d ? 0 : 0.5); }
    for (const x of [15, 39]) { F.part({ shadow: false }); F.line(x, 20, x, 26, REP, 0.3); } },
    over(P) { lager(P, skalle(), 14, 0); skug(P, 9, 58, 9, 2); skug(P, 47, 58, 9, 2); } },
  hatchery: { w: 52, h: 58, fw: 3, fh: 2, frames: 4, sk: [26, 55, 26, 2], rita(F, f) {
    const gl = [0, 0.14, 0.28, 0.14][f];
    F.part(); F.ell(26, 27, 21.4, 25, GLAS, { flat: 0.12, dl: -0.1 }); F.part({ shadow: false, line: false }); F.ell(26, 22, 12, 10, GULT, { flat: 1, dl: 0.12 + gl }); F.ell(26, 22, 16, 13, ramp(0xf8dca8, 4), { flat: 1, dl: -0.1, f: (x, y) => (((x - 26) / 12) ** 2 + ((y - 22) / 10) ** 2 < 1 ? 0.4 + gl : 0) });
    F.part({ shadow: false }); F.ell(26, 31, 18, 5, HALM, { f: (x, y) => (h(x, y, 5) - 0.5) * 0.9 }); agg(F, 15, 25, 3.4, ramp(0xdcecff, 5, { mid: 1 }), 0x5a90dc); agg(F, 37, 25, 3.4, ramp(0xffe0d0, 5, { mid: 1 }), RO[1]);
    agg(F, 26, 21.6, 5.4, AGG); F.part({ shadow: false, line: false }); for (const [x, y] of [[23, 18], [28, 16], [29, 22], [24, 24], [22, 22]]) F.pxs(0x6cc05a, x, y, x + 1, y, x, y + 1);
    F.part(); F.rect(25, 2, 2, 7, MORK, { rund: 'x' }); F.part(); F.poly([[23, 8], [29, 8], [32, 12], [20, 12]], ROTT, { l: 0.4 }); F.rect(22, 12, 8, 1, GULT, { l: 0.7 + gl, bev: 0 });
    F.part({ shadow: false, line: false }); for (let a = 0; a <= 60; a++) { const t = Math.PI * a / 60; for (const [q, l] of [[1, 0.6], [0.52, 0.45]]) F.rect(R(26 + Math.cos(t) * 21 * q), R(27 - Math.sin(t) * 24.4), 1, 1, VITT, { l: l - Math.cos(t) * 0.3, bev: 0 }); } for (let x = 7; x < 46; x++) F.rect(x, 15, 1, 1, VITT, { l: 0.5, bev: 0 }); for (let i = 0; i < 8; i++) F.pxs(0xffffff, 11 + i, 22 - i, 12 + i, 22 - i);
    // huset under kupolen
    F.part(); F.rect(4, 34, 44, 21, VITT, { l: 0.6, bev: 0.2, f: (x, y) => (h(x >> 2, y >> 2, 9) < 0.14 ? -0.2 : 0) }); F.part({ shadow: false }); F.rect(4, 50, 44, 5, STEN, { f: murverk(0, 4, 7) }); for (const x of [3, 46]) { F.part(); F.rect(x, 34, 3, 21, TRA, { rund: 'x' }); } F.part(); F.rect(1, 30, 50, 4, TRA, { rund: 'y', f: (x) => (x % 8 === 7 ? -0.5 : 0) });
    for (const [x, c] of [[9, 0x6cc05a], [34, 0xf08c4c]]) { F.part(); F.rect(x - 1, 37, 11, 11, TRA, { bev: 0.3 }); F.part({ shadow: false, line: false }); F.rect(x, 38, 9, 9, ramp(0xf8a850, 5), { l: 0.1 + gl, bev: 0, f: (a, b) => (b < 41 ? 0.4 : 0) }); for (const e of [x + 2, x + 6]) agg(F, e, 43, 1.7, AGG, c); F.part({ shadow: false }); F.rect(x, 45, 9, 2, HALM, { f: (a, b) => (h(a, b, 2) - 0.5) * 0.7, bev: 0 }); F.part(); F.rect(x - 2, 48, 13, 1, TRAL, { l: 0.7, bev: 0 }); }
    F.part(); F.ell(25.5, 43, 5.6, 5, TRA); F.rect(20, 42, 12, 13, TRA); F.part({ shadow: false }); F.ell(25.5, 43.4, 4.4, 4, TRAL); F.rect(21, 43, 10, 12, TRAL, { bev: 0.2, f: planka(3, 1) }); agg(F, 25.5, 45, 1.9, AGG, 0x6cc05a); F.px(29, 49, GU[0]); F.px(29, 50, GU[3]); tuva(F, 3, 55); tuva(F, 49, 55); } },
  lab: { w: 52, h: 58, fw: 3, fh: 2, frames: 4, sk: [26, 55, 26, 2], rita(F, f) {
    F.part(); F.rect(9, 4, 1, 20, STAL, { bev: 0 }); F.rect(7, 9, 5, 1, STAL, { bev: 0 }); F.rect(6, 14, 7, 1, STAL, { bev: 0 }); F.part({ shadow: false }); F.ell(9, 3, 1.4, 1.4, ROTT, { dl: f & 1 ? 0.5 : -0.6 });
    F.part(); F.rect(15, 16, 10, 8, STAL, { l: 0.3, f: (x, y) => (y % 3 === 0 && x > 16 && x < 23 ? -0.6 : 0) });
    F.part(); F.rect(27, 10, 7, 14, ramp(0x7ce05c, 5), { rund: 'x' }); F.rect(27, 10, 7, 3, GLAS, { rund: 'x' }); F.part({ shadow: false }); F.rect(26, 8, 9, 2, STAL, { l: 0.5 }); F.pxs(0xf0fff0, 29, 20 - f * 2, 31, 18 - ((f + 2) & 3), 30, 22 - (f & 1));
    F.part(); F.rect(41, 14, 3, 10, STAL, { rund: 'x' }); F.part(); F.ell(42, 9.6, 8.4, 7.4, STAL, { rot: -0.4 }); F.part({ shadow: false }); F.ell(40.6, 8.4, 7, 5.8, VITT, { rot: -0.4, flat: 0.4, dl: 0, f: (x, y) => ((x - 41) + (y - 9) > 0 ? 0.34 : -0.3) }); F.part(); F.line(41, 9, 35, 3, STAL, 0.1); F.ell(35, 2.6, 1.5, 1.5, ROTT);
    F.part(); F.rect(3, 27, 46, 28, VITT, { l: 0.62, bev: 0.22, f: (x) => ((x - 3) % 9 === 8 ? -0.26 : 0) }); F.part({ shadow: false }); F.rect(3, 31, 46, 2, BLATT, { l: 0.35 }); F.rect(3, 51, 46, 4, SKIFF, { l: 0.3 }); F.part(); F.rect(1, 23, 50, 5, SKIFF, { l: 0.4, bev: 0.35 });
    // fönstret mot labbet
    F.part(); F.rect(5, 34, 26, 15, SKIFF, { bev: 0.35 }); F.part({ shadow: false, line: false }); F.rect(6, 35, 24, 13, [0x5c8cac, 0x44708c, 0x365a78, 0x2a4660], { l: 0.1, bev: 0, f: (x, y) => ((x - 6 + y - 35) % 15 < 3 ? 0.4 : 0) }); F.rect(6, 45, 24, 3, VITT, { l: 0.4, bev: 0.3 });
    const kolv = (x, y, r, M) => { F.part({ shadow: false }); F.rect(x - 1, y - r - 3, 2, 4, GLAS, { l: 0.5, bev: 0 }); F.ell(x - 0.5, y, r, r, M); F.px(x - 1.6, y - 1, 0xffffff); }; kolv(11, 42.4, 2.8, ramp(0x7ce05c, 5)); kolv(19, 42.6, 2.4, LILA); for (const [x, M] of [[23, GULT], [25, ROTT], [27, BLATT]]) { F.rect(x, 39, 1, 2, GLAS, { bev: 0 }); F.rect(x, 41, 1, 4, M, { bev: 0 }); } F.pxs(0xd0ffb0, 10, 36 + (f & 1), 11, 35 + ((f >> 1) & 1)); F.pxs(0xe8c8ff, 18, 36 + ((f + 1) & 1));
    // skjutdörrarna i stål
    F.part(); F.rect(34, 35, 13, 20, SKIFF, { bev: 0.3 }); F.part(); F.rect(35, 36, 11, 19, STAL, { l: 0.45, f: (x) => (x === 40 ? -0.8 : x === 41 ? 0.3 : 0) }); for (const x of [36, 42]) F.rect(x, 38, 3, 5, GLAS, { l: 0.2, bev: 0.3 }); for (let y = 47; y <= 50; y++) for (let x = 35; x <= 45; x++) F.rect(x, y, 1, 1, varn(x, y) ? GULT : SVART, { l: 0.4, bev: 0 }); F.px(47, 42, f & 2 ? 0x8ce86a : RO[1]); F.px(47, 43, 0x443e3c);
    krona(F, [[4, 53, 3.2, -0.1], [8, 54, 2.6, -0.2]], LOV, 33); } },
  staff_hut: { w: 34, h: 44, fw: 2, fh: 2, sk: [17, 42, 17, 2], rita(F) {
    F.part(); F.rect(22, 1, 5, 11, STEN, { f: murverk(0, 3, 4) }); F.part(); F.rect(21, 0, 7, 2, STEN, { l: 0.65 });
    F.part(); F.rect(4, 21, 26, 21, TRA, { bev: 0, l: 0, f: (x, y) => { const u = (y - 21) % 4; return [0.72, 0.4, 0.1, -0.45][u] + (h(x >> 2, y >> 2, 4) - 0.5) * 0.2; } }); for (const x of [2, 29]) for (let y = 21; y < 41; y += 4) { F.part({ shadow: false }); F.ell(x + 0.6, y + 1.4, 1.7, 1.7, TRAL); F.px(x + 1, y + 1, STAM[2]); }
    fonster(F, 7, 28, 6, 6, TRAL, true); fonster(F, 23, 28, 5, 6, TRAL, false); dorr(F, 15, 27, 7, 15, GRONT); F.part({ shadow: false }); F.rect(17, 29, 3, 3, GLAS, { l: 0.3, bev: 0.3 }); for (const [x, c] of [[6, RO[1]], [8, GU[1]], [10, 0xff9cb8], [12, RO[1]]]) { F.px(x, 35, c); F.px(x, 36, GR[2]); }
    tak(F, 7, 15, 8, 26, 0, 34, ramp(0x74b04c, 6, { mid: 2 })); F.part({ shadow: false }); F.rect(7, 6, 20, 2, TRAL, { l: 0.7 }); F.part(); F.rect(12, 22, 10, 4, VITT, { l: 0.5 }); F.pxs(0x4a9450, 14, 23, 15, 23, 17, 23, 19, 23, 16, 24, 17, 24, 18, 24);
    F.part(); F.line(31, 25, 32, 38, TRAL, 0.5); F.poly([[30, 37], [34, 37], [34, 42], [30, 42]], HALM, { l: 0.3, f: (x) => (x & 1 ? -0.3 : 0.1) }); F.line(30, 37, 33, 37, ROTT, 0.3); F.part(); F.rect(0, 37, 5, 5, STAL, { rund: 'x' }); F.line(0, 37, 4, 37, STAL, 0.8); } },
};
// sockel till statyerna
function sockel(F, M) { F.part(); F.rect(6, 34, 24, 10, STEN, { bev: 0.25, f: murverk(0, 5, 8) }); F.part(); F.rect(4, 43, 28, 3, M, { l: 0.35 }); F.part(); F.rect(4, 31, 28, 4, M, { l: 0.65, bev: 0.25 }); }
// triceratopsskallen över entrén, framifrån: 28×26
const skalle = () => cached('skalle', () => {
  const F = Form(28, 27); F.part(); F.ell(13.5, 10, 12.4, 8.6, BEN, { flat: 0.3 }); for (let i = 0; i < 9; i++) { const a = Math.PI * (1.04 + i * 0.115); F.part({ shadow: false }); F.ell(13.5 + Math.cos(a) * 12, 10 + Math.sin(a) * 8.4, 1.5, 1.5, BEN); }
  F.part({ shadow: false }); for (const x of [7, 20]) F.ell(x, 8.6, 2.6, 2.6, BEN, { flat: 1, dl: -0.8 });
  F.part(); F.poly([[8, 9], [19, 9], [18, 18], [16, 24], [11, 24], [9, 18]], BEN, { l: 0.3, bev: 0.3, f: (x) => (x < 12 ? 0.25 : x > 16 ? -0.2 : 0) }); for (const x of [8, 17]) { F.rect(x, 13, 3, 3, INNE, { l: -0.3, bev: 0 }); } F.pxs(BEN[3], 12, 21, 15, 21, 12, 20, 15, 20); F.line(11, 23, 16, 23, BEN, -0.6);
  F.part(); F.tube([[8, 11, 1.7], [5, 6, 1.4], [5.4, 0.6, 0.4]], () => VITT); F.part(); F.tube([[19, 11, 1.7], [22, 6, 1.4], [21.6, 0.6, 0.4]], () => VITT); F.part(); F.tube([[13.5, 18, 1.5], [13.5, 13.4, 0.5]], () => VITT);
  const P = F.bake(); P.kontur(); return P; });

// Vinterpyntet på entrén: snö på stocken och pelarna och en tomteluva på skallen. Ritas ovanpå entrén, 10 bildpunkter högre.
export function vinterEntre() {
  return cached('o:gate:vinter', () => {
    const F = Form(56, 70), O = 10; F.oy = O; F.part();
    for (let x = 1; x <= 54; x++) { if (x > 15 && x < 40) continue; const y = 15.6 + ((x - 28) / 27) ** 2 * 8.4 - 3; for (let k = 0; k < 2 + (h(x >> 1, 2, 61) < 0.4 ? 1 : 0); k++) F.rect(x, R(y) - 1 + k, 1, 1, SNO, { l: 0.9 - k * 0.35, bev: 0 }); }
    for (const x of [2, 40]) { F.part(); F.ell(x + 6.5, 23.6, 7.4, 1.9, SNO); F.px(x + 3, 26, SNO[1]); F.px(x + 10, 26, SNO[2]); }
    F.part(); F.tube([[27, 3, 7.4], [28, -2, 5], [32, -6, 2.6], [37, -4, 1.4]], () => ROTT); F.part(); F.rect(18, 2, 19, 4, SNO, { rund: 'y' }); F.part(); F.ell(38, -2.4, 2.4, 2.4, SNO);
    const P = F.bake(); P.kontur(); return P.canvas(); });
}

export const OBJ_META = Object.fromEntries(Object.entries(OBJ).map(([k, o]) => [k, { w: o.w, h: o.h, fw: o.fw, fh: o.fh, frames: o.frames || 1 }]));
export function objCanvas(key, { frame = 0 } = {}) {
  const k = OBJ[key] ? key : 'rock_small', o = OBJ[k], n = o.frames || 1, f = (((frame | 0) % n) + n) % n;
  return cached('o:' + k + ':' + f, () => { const F = Form(o.w, o.h); o.rita(F, f); const P = F.bake(); P.kontur(); if (o.over) o.over(P, f); if (o.sk) skug(P, ...o.sk); return P.canvas(); });
}

/* ---------- safarijeepen: 26×20 från sidan, 20×20 framifrån och bakifrån ---------- */
const passagerare = (F, x, y, i) => { F.part({ shadow: false }); const H = HUD[[0, 2, 4, 1][i]]; F.rect(x, y, 3, 4, H, { l: 0.4, bev: 0 }); F.rect(x, y - 1, 3, 2, [HALM, ROTT, BLATT, GRONT][i], { l: 0.4, bev: 0 }); };
const JEEP = ramp(0xe4c07c, 6, { mid: 2 });
export function jeep(n = 0, frame = 0, face = 'r') {
  const v = face === 'l', b = frame & 1, fb = face === 'u' || face === 'd';
  return cached(`jeep:${n}:${b}:${face}`, () => {
    const F = Form(fb ? 20 : 28, 21);
    if (fb) {
      for (const x of [2, 16]) { F.part(); F.rect(x, 5 + b, 1, 7, STAL, { bev: 0 }); } for (let i = 0; i < Math.min(4, n); i++) passagerare(F, 3 + i * 3 + (i > 1 ? 1 : 0), 7 + b, i);
      for (const x of [1, 15]) { F.part(); F.rect(x, 14, 4, 5, MORK, { rund: 'x' }); F.add(x + 1, 15 + b, 0.4); F.add(x + 2, 17 - b, 0.4); }
      F.part(); F.rect(1, 10 + b, 18, 7, JEEP, { l: 0.4, bev: 0.35 }); F.rect(1, 14 + b, 18, 1, GRONT, { l: 0.2, bev: 0 });
      if (face === 'd') { F.rect(6, 11 + b, 8, 3, SVART, { l: 0.1, bev: 0, f: (x) => (x & 1 ? 0.7 : 0) }); for (const x of [3, 15]) F.rect(x, 11 + b, 2, 2, GULT, { l: 0.8, bev: 0.2 }); } else { F.part(); F.ell(9.6, 13 + b, 3.4, 3.2, MORK); F.ell(9.6, 13 + b, 1.4, 1.3, STAL); for (const x of [2, 16]) F.rect(x, 11 + b, 2, 2, ROTT, { l: 0.5, bev: 0 }); }
      markis(F, 1, 3 + b, 18, 3, GRONT, VITT, 3);
    } else {
      for (const x of [5, 17]) { F.part(); F.rect(x, 5 + b, 1, 7, STAL, { bev: 0 }); } for (let i = 0; i < Math.min(4, n); i++) passagerare(F, 6 + i * 3 - (i > 1 ? 1 : 0), 7 + b, i);
      F.part(); F.line(19, 7 + b, 20, 10 + b, GLAS, 0.7); F.part(); F.poly([[2, 10 + b], [20, 10 + b], [21, 11 + b], [26, 12 + b], [26, 17 + b], [2, 17 + b]], JEEP, { l: 0.4, bev: 0.35 }); F.rect(2, 14 + b, 24, 1, GRONT, { l: 0.3, bev: 0 }); F.addLine(12, 11 + b, 12, 16 + b, -0.5); F.rect(25, 13 + b, 1, 2, GULT, { l: 0.9, bev: 0 }); F.rect(2, 12 + b, 1, 2, ROTT, { l: 0.5, bev: 0 });
      for (const x of [7, 21]) { F.part(); F.ell(x, 16.4, 3, 3, MORK); F.ell(x, 16.4, 1.2, 1.2, STAL); F.add(x + (b ? 1 : -1), 16 + (b ? -2 : 2), 0.4); }
      markis(F, 3, 3 + b, 17, 3, GRONT, VITT, 3);
    }
    const P = F.bake(); P.kontur(); skug(P, fb ? 10 : 14, 19.4, fb ? 9 : 13, 1.3); const c = P.canvas(); return v ? flipX(c) : c; });
}

/* ---------- skräp, 8×8: 0 papper, 1 burk, 2 glasspinne, 3 påse ---------- */
export function litter(kind = 0) {
  kind = ((kind | 0) % 4 + 4) % 4;
  return cached('l:' + kind, () => {
    const F = Form(8, 8); F.part();
    if (kind === 0) { F.poly([[1, 3], [4, 1], [7, 3], [6, 6], [2, 7]], VITT, { l: 0.3, f: (x, y) => ((x + y) % 3 === 0 ? -0.4 : 0.1) }); }
    else if (kind === 1) { F.cap(2.4, 5, 5.4, 3.4, 1.5, 1.5, ROTT); F.px(6, 3, STAL[0]); F.px(6, 4, STAL[2]); F.px(3, 4, CREAM); }
    else if (kind === 2) { F.cap(4.6, 4.4, 6.6, 6.4, 0.5, 0.5, TRAL); F.part(); F.cap(2, 2, 3.6, 3.6, 1.4, 1.4, ROSA); }
    else { F.poly([[1, 2], [6, 2], [7, 7], [2, 7]], TRAL, { l: 0.35 }); F.px(4, 4, RO[1]); F.px(3, 4, RO[1]); F.px(4, 5, GU[1]); }
    const P = F.bake(); P.kontur(); return P.canvas(); });
}
