// folk.js – gäster, barn, vip och personal i Dino Zoo Tycoon (omritade 23 dec 2026, Drömgården-stilen).
// 18×25, fötterna på rad 23, kroppen 8 bred och centrerad på x 8,5. dir 0 ner, 1 upp, 2 vänster (speglad), 3 höger.
import { Pix, PAL, mix, rng, cached, flipX } from './kit.js';

const RO = PAL.rod, BL = PAL.bla, GU = PAL.gul, SF = PAL.skiffer;
export const PERSON = { w: 18, h: 25, ox: 9, footY: 23, anims: { idle: 4, walk: 4, sit: 1, eat: 4, cheer: 4 } };
const T4 = new Map();
const r4 = (b, l = 0.32, d = 0.3) => { const k = b + ':' + l + ':' + d; let r = T4.get(k); if (!r) { r = [mix(b, 0xfff0c8, l), b, mix(b, 0x502848, d), mix(b, 0x38182c, d + 0.26)]; T4.set(k, r); } return r; };
export const HUD = [r4(0xf8cca4, 0.35, 0.26), r4(0xffd8c0, 0.35, 0.26), r4(0xdc9c64, 0.3, 0.28), r4(0xa86c44, 0.28, 0.3), r4(0x744a34, 0.26, 0.34)];
const OGA = 0x38202a, STAL = r4(0xa8a4a0), BRUN = r4(0x98603a), GULT = r4(0xf4c848), SVART = r4(0x54424a), HALM = r4(0xecd088), ROTT = r4(0xdc5044), SAND = r4(0xdcbc7c), GRON = r4(0x74b444), BLATT = r4(0x4c88d4);

const HAIRS = [0x4c3428, 0x7c4a2c, 0xb06c38, 0xecc058, 0xd06830, 0x40303a, 0xf4d078, 0x984e2c], GREY = [0xc0b4a8, 0xf0e8dc];
const SHIRTS = [0xe0584a, 0x4c88d4, 0xf4c848, 0x74b444, 0x9c68c8, 0xf4e8d4, 0xee8c38, 0x48b0a8, 0xf08c9c, 0x6888b8, 0xc8403c, 0x94cc58];
const PANTS = [0x4870b4, 0x485890, 0x98785a, 0x5c5460, 0x98603a, 0x607890, 0xdcbc7c, 0x6c4894], SHOES = [0x7c4a2c, 0x54424a, 0xf4e8d4, 0xc8403c, 0x4c78c8];

export function randomLook(seed = 0) {
  const r = rng(Math.imul(seed | 0, 2654435761) + 97); r();
  const pick = (a) => a[(r() * a.length) | 0];
  const child = r() < 0.3, old = !child && r() < 0.14, skin = (r() * 5) | 0;
  const style = child ? pick([0, 0, 1, 3, 5, 5, 4]) : old ? pick([2, 2, 0, 3]) : pick([0, 0, 1, 1, 3, 4, 2]);
  const hair = old ? pick(GREY) : skin >= 3 ? pick([HAIRS[0], HAIRS[5], HAIRS[0], HAIRS[1]]) : pick(HAIRS);
  const hr = r(), hat = hr < 0.52 ? 0 : hr < 0.72 ? 1 : hr < 0.86 ? 2 : 3;
  const shirt = pick(SHIRTS), br = r(), bottom = style === 1 || style === 5 || style === 3 ? (br < 0.4 ? 2 : br < 0.65 ? 1 : 0) : br < 0.4 ? 1 : 0;
  return {
    child, skin, hair, style, hat, hatCol: hat === 3 ? pick([0x6cc05a, 0x5a90dc, 0xe8804c, 0xa874d0]) : pick([0xe0584a, 0x4c88d4, 0x74b444, 0xf4e8d4, 0xf4c848, 0x9c68c8]),
    shirt, sleeve: r() < 0.4 ? 1 : 0, motif: (r() * 4) | 0, bottom, pants: bottom === 2 && r() < 0.5 ? shirt : pick(PANTS), shoes: pick(SHOES),
    food: pick([0xff9cb8, GU[1], 0xa8e4c0, 0xf08030]), sak: hat !== 3 ? (r() * 9) | 0 : 9, skagg: !child && (style === 0 || style === 2) && r() < 0.35 ? 1 : 0,
  };
}
export function staffLook(role, seed = 0) {
  const r = rng(Math.imul((seed | 0) + 7, 40503) + (role === 'keeper' ? 1 : role === 'janitor' ? 2 : role === 'guard' ? 4 : 3)); r();
  const skin = (r() * 5) | 0, hair = skin >= 3 ? HAIRS[0] : HAIRS[(r() * HAIRS.length) | 0], style = (r() * 2) | 0;
  const base = { child: false, skin, hair, style, sleeve: 1, motif: 0, bottom: 0, shoes: 0x54424a, role };
  if (role === 'janitor') return { ...base, hat: 1, hatCol: BL[1], shirt: 0xf4e8d4, pants: 0x4c88d4, overall: 1, prop: 'broom' };
  if (role === 'guard') return { ...base, hat: 1, hatCol: 0x40507c, shirt: 0x4c68a8, pants: 0x40507c, overall: 0, balte: 1, prop: 'torch' };   // nattvakten: mörkblå uniform, keps och ficklampa
  if (role === 'scientist') return { ...base, style: style ? 3 : 0, hat: 0, hatCol: 0, shirt: 0xf8f0e4, pants: SF[3], coat: 1, glasses: 1 };
  return { ...base, role: 'keeper', hat: 4, hatCol: 0xdcbc7c, shirt: 0xe4d098, pants: 0x58903c, overall: 1, prop: 'bucket' };
}
const LKEYS = ['child', 'skin', 'hair', 'style', 'hat', 'hatCol', 'shirt', 'sleeve', 'motif', 'bottom', 'pants', 'shoes', 'food', 'overall', 'coat', 'glasses', 'prop', 'sak', 'skagg', 'balte'];
const LK = new WeakMap();
function lookKey(l) { let k = LK.get(l); if (!k) { k = LKEYS.map((n) => +l[n] || (l[n] ? String(l[n]) : 0)).join(','); LK.set(l, k); } return k; }

function figur(o, dir, anim, f) {
  const P = Pix(PERSON.w, PERSON.h), B4 = (x, y, w, h, c) => { if (w > 0 && h > 0) P.rect(x, y, w, h, c); }, X = (x, y, c) => P.px(x, y, c);
  const barn = !!o.child, sida = dir === 3, rygg = dir === 1, sit = anim === 'sit', cheer = anim === 'cheer', eat = anim === 'eat', atHog = eat && f >= 2, upp = f & 1;
  const steg = anim === 'walk' ? [1, 0, -1, 0][f] : 0, ned = steg ? 1 : 0, hopp = cheer && upp ? 2 : 0, blund = anim === 'idle' && f === 3;
  const G = 23 - hopp, ben = sit ? 3 : barn ? 4 : 6, kropp = barn ? 5 : 7, kt = G - ben - kropp + 1 + ned, h = kt - 8, bt = kt + kropp;
  const hud = HUD[o.skin] || HUD[0], H = r4(o.hair ?? HAIRS[0]), T = r4(o.shirt ?? SHIRTS[0], 0.34), B = r4(o.pants ?? PANTS[0]), S = r4(o.shoes ?? SHOES[0]), M = o.hatCol ? r4(o.hatCol, 0.4) : T;
  const kj = (o.bottom | 0) === 2, sh = (o.bottom | 0) === 1, st = o.style | 0, hatt = o.hat | 0, sak = o.sak | 0, x0 = sida ? 6 : 5, w = sida ? 6 : 8;
  // ---------- ben ----------
  const ettBen = (x, lyft, dx, mork) => {
    const t = bt - 1, b = G - 1 - lyft, F = sh || kj ? hud : B, k = mork ? 1 : 0;
    for (let y = t; y <= b; y++) { const u = Math.round(dx * (y - t) / Math.max(1, b - t)), hy = sh && y < t + 2 ? B : F; X(x + u, y, hy[k]); X(x + 1 + u, y, hy[k + 1]); if (!barn && !sida) X(x + 2 + u, y, hy[Math.min(3, k + 1)]); }
    const bw = sida ? 4 : barn ? 2 : 3; B4(x + dx, b, bw, 2, S[1 + k]); B4(x + dx, b, bw - 1, 1, S[k]); };
  if (sit) {   // knäna framåt
    const L = kj || sh ? hud : B;
    if (sida) { B4(7, bt - 1, 6, 2, B[0]); B4(7, bt, 6, 1, B[1]); B4(11, bt + 1, 2, 2, L[1]); B4(11, G - 1, 4, 1, S[0]); B4(11, G, 4, 1, S[1]); }
    else if (rygg) { B4(5, bt - 1, 8, 2, B[1]); B4(5, bt + 1, 8, 1, B[2]); }
    else { B4(5, bt - 1, 8, 2, B[0]); B4(5, bt, 8, 1, B[1]); X(8, bt, B[2]); X(9, bt, B[2]); for (const x of [5, 10]) { B4(x, bt + 1, 3, 1, L[1]); B4(x, G - 1, 3, 1, S[0]); B4(x, G, 3, 1, S[1]); } }
  } else if (sida) { ettBen(8, steg > 0 ? 1 : 0, -2 * steg, true); ettBen(7, steg < 0 ? 1 : 0, 2 * steg, false); }
  else { ettBen(barn ? 6 : 5, steg > 0 ? 2 : 0, 0, false); ettBen(barn ? 9 : 10, steg < 0 ? 2 : 0, 0, false); }
  // ---------- armar bakom ----------
  const an = barn ? 4 : 6, L = o.sleeve ? 9 : 2, tyg = (i, k) => (i >= an - 1 || i >= L ? hud : T)[Math.min(3, k)];
  const sidarm = (x, dx, k) => { for (let i = 0; i < an; i++) { const u = Math.round(dx * i / an); X(x + u, kt + 1 + i, tyg(i, k)); X(x + 1 + u, kt + 1 + i, tyg(i, k + 1)); } };
  if (sida && !cheer && !eat) sidarm(8, 3 * steg, 1);
  // ---------- kropp ----------
  for (let j = 0; j < kropp; j++) {
    const F = kj && j >= kropp - (barn ? 2 : 3) ? B : !kj && !o.coat && j >= kropp - 1 ? B : T, ut = kj && !sit && j >= kropp - 2 ? 1 : 0;
    for (let i = -ut; i < w + ut; i++) {
      let c = i < 2 - ut ? F[0] : i >= w - 2 ? F[2] : F[1]; if (j === 0) c = mix(c, F[2], 0.35); if (kj && F === B && (i + 9) % 3 === 0) c = B[2];
      if (o.motif === 1 && F === T && !o.overall && !o.coat && j % 2 === 1) c = mix(c, 0xfff8ec, 0.55);
      X(x0 + i, kt + j, c); } }
  if (kj && !barn && !sit) B4(x0 - 1, bt, w + 2, 1, B[2]);
  if (o.coat) { const e = sit ? 0 : 2; B4(x0, bt, w, e, T[1]); B4(x0 + w - 2, bt, 2, e, T[2]); if (!rygg) { const c = sida ? x0 + w - 2 : 8; B4(c, kt, 2, 2, BLATT[1]); B4(c, kt + 2, 1, kropp + e - 2, T[3]); X(c + (sida ? -2 : 3), kt + 3, BLATT[1]); } }
  if (o.balte) { B4(x0, bt - 2, w, 1, SVART[2]); if (!rygg) X(x0 + (w >> 1), bt - 2, GULT[0]); if (!rygg && !sida) X(11, kt + 2, GULT[0]); }
  if (o.overall) {
    if (sida) { B4(x0 + 1, kt + 2, w - 1, kropp - 2, B[1]); B4(x0 + 1, kt + 2, 1, kropp - 2, B[0]); B4(x0 + w - 1, kt + 3, 1, kropp - 3, B[2]); B4(x0 + 2, kt, 1, 2, B[1]); }
    else { B4(x0 + 1, kt + 2, w - 2, kropp - 2, B[1]); B4(x0 + 1, kt + 3, 1, kropp - 3, B[0]); B4(x0 + w - 2, kt + 3, 1, kropp - 3, B[2]); B4(x0, bt - 2, w, 2, B[1]); B4(x0 + w - 1, bt - 2, 1, 2, B[2]); for (const q of [1, w - 2]) B4(x0 + q, kt, 1, 3, B[1]); if (!rygg) { B4(x0 + 3, kt + 3, 2, 2, B[2]); X(x0 + 1, kt + 2, GULT[0]); X(x0 + w - 2, kt + 2, GULT[1]); } }
  } else if (!rygg && !sida && !o.coat) {
    if (o.motif === 2 && !barn) { X(7, kt + 3, 0x3f8438); B4(8, kt + 2, 2, 2, 0x6cc05a); X(10, kt + 2, 0x6cc05a); X(7, kt + 4, 0x3f8438); X(9, kt + 4, 0x3f8438); }   // dinotröja
    else if (o.motif === 3 || barn) { X(8, kt, hud[1]); X(9, kt, hud[2]); } else { X(7, kt, T[0]); X(8, kt, hud[1]); X(9, kt, hud[2]); X(10, kt, T[2]); }
  }
  if (sak === 1 && !barn) {   // ryggsäck
    const V = r4(0xee8c38);
    if (rygg) { B4(5, kt, 8, 6, V[1]); B4(5, kt, 8, 1, V[0]); B4(12, kt + 1, 1, 5, V[2]); B4(6, kt + 3, 6, 1, V[3]); X(8, kt + 4, GULT[0]); } else if (sida) { B4(3, kt, 4, 6, V[1]); B4(3, kt, 4, 1, V[0]); B4(3, kt + 5, 4, 1, V[3]); } else { B4(6, kt, 1, 5, V[1]); B4(11, kt, 1, 5, V[2]); } }
  if (sak === 2 && !barn && !rygg) { const c = sida ? 10 : 7, b = sida ? 2 : 4; B4(c, kt + 2, b, 3, SVART[2]); B4(c, kt + 2, b, 1, SVART[0]); X(c + 1, kt + 3, 0xb8e4f0); X(sida ? 9 : 7, kt, BRUN[2]); X(sida ? 9 : 10, kt, BRUN[2]); }   // kamera
  // ---------- armar framför ----------
  const glass = (x, y) => { const c = r4(o.food ?? 0xff9cb8); B4(x, y, 3, 2, c[1]); X(x, y, c[0]); X(x + 1, y - 1, c[0]); X(x + 2, y + 1, c[2]); X(x + 1, y + 2, 0xf0bc70); X(x + 1, y + 3, 0xd8a058); };
  if (cheer) {
    if (sida) for (let i = 0; i < an; i++) { X(8 + (i >> 1), kt + 1 - i, tyg(i, 0)); X(9 + (i >> 1), kt + 1 - i, tyg(i, 1)); }
    else for (const [x, d] of [[3, -1], [13, 1]]) for (let i = 0; i < an; i++) { const u = Math.round(d * (i / an) * (upp ? 2 : 1)); X(x + u, kt + 1 - i, tyg(i, d < 0 ? 0 : 1)); X(x + 1 + u, kt + 1 - i, tyg(i, d < 0 ? 1 : 2)); }
  } else if (sida) {
    if (eat) { const y = atHog ? -1 : 2; B4(8, kt + 1, 2, 2, T[1]); B4(9, kt + 2 + (y > 0 ? 1 : 0), 3, 2, o.sleeve ? T[1] : hud[1]); B4(12, kt + 2 + y, 2, 1, hud[1]); glass(13, kt - 2 + y); } else sidarm(7, -3 * steg, 0);
  } else for (const [x, s] of [[3, steg], [13, -steg]]) {
    if (eat && !rygg && x === 13) { B4(13, kt + 1, 2, 2, T[1]); B4(12, kt + 3 - (atHog ? 1 : 0), 3, 1, o.sleeve ? T[2] : hud[1]); glass(atHog ? 11 : 12, kt - (atHog ? 3 : 0)); X(12, kt + (atHog ? 1 : 3), hud[1]); continue; }
    for (let i = 0; i < an - (sit ? 1 : 0); i++) { const k = x === 3 ? 0 : 1, y = kt + 1 + i - (s > 0 ? 1 : 0); X(x, y, tyg(i, k)); X(x + 1, y, tyg(i, k + 1)); }
  }
  // ---------- huvud 8×8 ----------
  const hx = x0, kind = mix(hud[1], 0xf06070, 0.45), mun = cheer ? RO[3] : hud[3];
  B4(hx + 1, h, 6, 8, hud[1]); B4(hx, h + 1, 8, 6, hud[1]); B4(hx, h + 3, 1, 3, hud[0]); B4(hx + 1, h + 3, 2, 1, hud[0]); B4(hx + 7, h + 2, 1, 5, hud[2]); B4(hx + 1, h + 7, 6, 1, hud[2]);
  if (!rygg && sida) {
    X(hx + 8, h + 5, hud[1]); if (blund) X(hx + 5, h + 5, hud[3]); else B4(hx + 5, h + 4, 1, 2, OGA); X(hx + 4, h + 6, kind); X(hx + 6, h + 7, mun); if (cheer) X(hx + 7, h + 7, mun); X(hx + 2, h + 5, hud[2]);
    if (o.skagg) { B4(hx + 3, h + 6, 5, 2, H[1]); X(hx + 6, h + 6, hud[3]); } if (o.glasses) { B4(hx + 4, h + 4, 3, 2, 0x3c5878); X(hx + 5, h + 4, 0xc8ecff); X(hx + 3, h + 4, 0x3c5878); }
  } else if (!rygg) {
    for (const e of [2, 5]) if (blund) X(hx + e, h + 5, hud[3]); else B4(hx + e, h + 4, 1, 2, OGA);
    X(hx + 1, h + 6, kind); X(hx + 6, h + 6, kind); B4(hx + 3, h + 6, 2, cheer ? 2 : 1, mun);
    if (o.skagg) { B4(hx, h + 6, 8, 2, H[1]); B4(hx + 1, h + 7, 6, 1, H[2]); B4(hx + 3, h + 6, 2, 1, hud[3]); }
    if (o.glasses) { for (const e of [1, 5]) { B4(hx + e, h + 4, 2, 2, 0x3c5878); X(hx + e, h + 4, 0xc8ecff); } B4(hx + 3, h + 4, 2, 1, 0x3c5878); }
  }
  // ---------- hår: 0 kort, 1 långt, 2 snagg, 3 tofs, 4 lockigt, 5 flätor ----------
  const snagg = st === 2, lock = st === 4, topp = snagg ? 0 : -1, lang = barn ? 9 : 11;
  if (hatt !== 3) {
    for (let j = topp; j < (rygg ? (snagg ? 5 : 7) : 3); j++) for (let i = 0; i < 8; i++) {
      if ((j === topp || (rygg && j === 6)) && (i === 0 || i === 7)) continue;
      if (!rygg && j === 2) { if (snagg && !(i === 0 || i === 7)) continue; if (!sida && (i === 3 || i === 4) && !lock) continue; if (sida && i > 5) continue; }
      let c = i > 5 ? H[2] : H[1]; if (j <= 0 && i > 1 && i < 5) c = H[0]; if (rygg && ((j > 1 && i % 3 === 2) || j === 6)) c = H[2]; X(hx + i, h + j, c); }
    if (!rygg && !snagg) { if (sida) { B4(hx, h + 2, 3, st === 0 ? 3 : 5, H[1]); B4(hx, h + 3, 1, 2, H[0]); X(hx + 2, h + 4, st === 0 ? hud[1] : H[2]); } else { B4(hx, h + 2, 1, 3, H[1]); B4(hx + 7, h + 2, 1, 3, H[2]); } }
    if (st === 1) {
      if (rygg) for (let j = 6; j < lang; j++) for (let i = 0; i < 8; i++) X(hx + i, h + j, i % 3 === 2 || j === lang - 1 ? H[2] : i < 2 ? H[0] : H[1]);
      else if (sida) { B4(hx - 1, h + 2, 4, lang - 3, H[1]); B4(hx - 1, h + 3, 1, lang - 5, H[0]); B4(hx + 2, h + 5, 1, lang - 6, H[2]); B4(hx - 1, h + lang - 2, 4, 1, H[2]); }
      else { B4(hx - 1, h + 2, 2, lang - 3, H[1]); B4(hx - 1, h + 3, 1, lang - 5, H[0]); B4(hx + 7, h + 2, 2, lang - 3, H[2]); X(hx + 7, h + 3, H[1]); }
    }
    if (st === 3) {
      if (rygg) { B4(hx + 3, h + 3, 3, 7, H[1]); B4(hx + 3, h + 4, 1, 5, H[0]); B4(hx + 5, h + 4, 1, 6, H[2]); B4(hx + 3, h + 2, 3, 1, ROTT[1]); }
      else if (sida) { B4(hx - 2, h + 1 + ned, 2, 6, H[1]); B4(hx - 3, h + 2 + ned, 1, 4, H[0]); X(hx - 2, h + 7 + ned, H[2]); B4(hx - 1, h + 1, 1, 2, ROTT[1]); }
      else { B4(hx + 8, h + 1 + ned, 2, 6, H[1]); X(hx + 9, h + 6 + ned, H[2]); X(hx + 8, h + 7 + ned, H[2]); B4(hx + 7, h + 1, 1, 2, ROTT[1]); }
    }
    if (lock) for (const [i, j] of rygg ? [[-1, 1], [-1, 4], [7, 1], [7, 4], [1, -2], [4, -2], [-1, 6], [7, 6], [2, 7], [5, 7]] : sida ? [[-1, 1], [-1, 4], [1, -2], [4, -2], [-1, 6], [1, 6]] : [[-1, 1], [-1, 4], [7, 1], [7, 4], [1, -2], [4, -2]]) { B4(hx + i, h + j, 2, 2, H[1]); X(hx + i, h + j, H[0]); X(hx + i + 1, h + j + 1, H[2]); }
    if (st === 5) { const fl = (x) => { for (let j = 0; j < 4; j++) { X(x, h + 5 + j + ned, j % 2 ? H[2] : H[0]); X(x + 1, h + 5 + j + ned, j % 2 ? H[1] : H[2]); } B4(x, h + 4 + ned, 2, 1, ROTT[0]); X(x, h + 9 + ned, ROTT[1]); }; if (sida) fl(hx); else { fl(hx - 1); fl(hx + 7); } }
  }
  // ---------- hatt: 1 keps, 2 solhatt, 3 dinohuva, 4 safarihatt ----------
  if (hatt === 1) {
    B4(hx + 1, h - 2, 6, 1, M[0]); B4(hx, h - 1, 8, 3, M[1]); B4(hx, h - 1, 2, 2, M[0]); B4(hx + 6, h - 1, 2, 3, M[2]);
    if (sida) { B4(hx + 5, h + 1, 6, 1, M[1]); B4(hx + 6, h + 2, 5, 1, M[3]); } else if (!rygg) { B4(hx, h + 1, 8, 1, M[0]); B4(hx, h + 2, 8, 1, M[3]); B4(hx + 3, h - 1, 2, 1, 0xfff8e8); } else B4(hx + 2, h + 1, 4, 1, H[1]); }
  if (hatt === 2 || hatt === 4) {
    const V = hatt === 2 ? HALM : M, D = hatt === 2 ? M : BRUN, b = hatt === 2 ? 2 : 1;
    B4(hx + 1, h - 3, 6, 1, V[0]); B4(hx, h - 2, 8, 2, V[1]); B4(hx, h - 2, 2, 2, V[0]); B4(hx + 6, h - 2, 2, 2, V[2]); B4(hx, h, 8, 1, D[1]); B4(hx + 6, h, 2, 1, D[2]); B4(hx - b, h + 1, 8 + 2 * b, 1, V[0]); B4(hx - b, h + 2, 8 + 2 * b, 1, V[2]); if (hatt === 4) B4(hx + 3, h - 2, 1, 2, V[2]); }
  if (hatt === 3) {   // dinohuva: rund huva med ögon, tänder i kanten och taggar på hjässan
    for (let j = -2; j < 8; j++) for (let i = -1; i < 9; i++) {
      if ((j === -2 || j === 7) && (i < 1 || i > 6)) continue; if (j === -1 && (i < 0 || i > 7)) continue; if (!rygg && j > 2 && (sida ? i > 2 : i > 0 && i < 7)) continue;
      X(hx + i, h + j, i < 2 && j < 4 ? M[0] : i > 6 || j > 5 ? M[2] : M[1]); }
    if (sida) { for (const [a, b] of [[1, -3], [-2, 0], [-2, 3]]) { B4(hx + a, h + b, 2, 2, GULT[1]); X(hx + a, h + b, GULT[0]); } B4(hx + 6, h - 1, 2, 2, 0xfff8ec); X(hx + 7, h, OGA); for (const a of [4, 6, 8]) X(hx + a, h + 3, 0xfff8ec); }
    else { B4(hx + 3, h - 3, 2, 2, GULT[1]); X(hx + 3, h - 3, GULT[0]); if (rygg) for (const b of [1, 4]) { B4(hx + 3, h + b, 2, 2, GULT[1]); X(hx + 4, h + b + 1, GULT[2]); } else { for (const a of [0, 6]) { B4(hx + a, h - 1, 2, 2, 0xfff8ec); X(hx + a + (a ? 0 : 1), h, OGA); } for (const a of [1, 3, 4, 6]) X(hx + a, h + 3, 0xfff8ec); } }
  }
  // ---------- det man håller i ----------
  const hy = kt + an, hand = sida ? [8 - 2 * steg + (steg ? 0 : 2), hy] : [rygg ? 3 : 14, hy - (steg < 0 ? 1 : 0)];
  if (sak === 3 && barn && !eat && !cheer && !sit) {   // ballong
    const bx = Math.min(14, hand[0]), C = r4([0xe0584a, 0xf4c848, 0x4c88d4, 0x6cc05a][o.skin & 3]), by = 2; for (let y = by + 5; y < hand[1]; y++) X(bx + (y % 6 > 3 ? 1 : 0), y, 0x8c6c58);
    B4(bx - 1, by - 1, 3, 7, C[1]); B4(bx - 2, by, 5, 5, C[1]); B4(bx + 1, by + 1, 2, 3, C[2]); B4(bx - 1, by + 5, 3, 1, C[2]); X(bx - 1, by + 1, 0xfff8ec); X(bx - 1, by, C[0]); X(bx, by, C[0]); }
  if (o.prop === 'bucket' && !cheer) { const b = Math.min(13, hand[0] - 1), y = hand[1]; B4(b, y + 1, 4, 4, STAL[1]); B4(b, y + 1, 1, 4, STAL[0]); B4(b + 3, y + 1, 1, 4, STAL[2]); B4(b, y + 1, 4, 1, GRON[1]); X(b + 1, y, GRON[0]); X(b + 2, y, ROTT[0]); }
  if (o.prop === 'broom') { const x = (sida ? 13 : rygg ? 3 : 14) + (sida && steg ? 1 : 0); for (let y = kt - 4; y < G - 2; y++) X(x, y, y % 5 ? SAND[1] : SAND[2]); B4(x - 1, G - 3, 3, 1, ROTT[1]); B4(x - 1, G - 2, 3, 2, GULT[1]); X(x - 1, G - 1, GULT[2]); X(x + 1, G - 1, GULT[2]); X(x, G, GULT[2]); X(x, hy, hud[1]); }
  if (o.prop === 'torch' && !cheer) { const [x, y] = hand; B4(x - 1, y, 3, 2, SVART[1]); X(x + 1, y, GULT[0]); X(x + 1, y + 1, GULT[1]); }
  P.kontur();
  // markskuggan ligger kvar på marken när man hoppar av glädje
  for (let y = 22; y <= 24; y++) for (let x = 3; x <= 14; x++) if (((x - 8.5) / 6) ** 2 + ((y - 23) / 1.5) ** 2 <= 1 && P.get(x, y) < 0) P.px(x, y, 0x1e1a14, 0.26);
  return P.canvas();
}
const DEFAULT_LOOK = randomLook(1);
export function person(look, dir = 0, anim = 'idle', frame = 0) {
  look = look || DEFAULT_LOOK; dir &= 3;
  if (!PERSON.anims[anim]) anim = 'idle';
  const n = PERSON.anims[anim], f = (((frame | 0) % n) + n) % n;
  return cached('p:' + lookKey(look) + ':' + dir + ':' + anim + ':' + f, () => (dir === 2 ? flipX(person(look, 3, anim, f)) : figur(look, dir, anim, f)));
}
