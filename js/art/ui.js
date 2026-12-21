// Dino Zoo Tycoon – menygrafiken: 9-delade paneler och knappar, ikoner, pratbubblor, eget pixeltypsnitt, logga och appikon.
// Allt ritas i kod med kit.js (Drömgården-stilen). 1 bildpunkt här = 1 spelpixel; motorn förstorar med heltal.
// Formspråk: pergament med fossilspiraler i hörnen, mörkt trä med bennitar, gröna bladknappar.
import { Pix, PAL, css, mul, mix, hash, cached } from './kit.js';

const TRA = PAL.tra, PP = PAL.papper, GRAS = PAL.gras, GUL = PAL.gul, ROD = PAL.rod, BLA = PAL.bla, STEN = PAL.sten;
const MORK = 0x4a2a14, KANT = 0x6b4226, VIT = 0xfff8ec;

// =====================================================================================================
// Hjälpfunktioner
// =====================================================================================================
const CUT = { 0: [], 1: [1], 2: [2, 1], 3: [3, 1, 1], 4: [4, 2, 1, 1], 5: [5, 3, 2, 1, 1], 6: [6, 4, 3, 2, 1, 1] };
function inRR(px, py, x, y, w, h, r) {
  if (px < x || py < y || px >= x + w || py >= y + h) return false;
  const c = CUT[r] || [], dx = Math.min(px - x, x + w - 1 - px), dy = Math.min(py - y, y + h - 1 - py);
  return !(dy < c.length && dx < c[dy]);
}
// rundad platta: kant k, yta f, ljus inre kant uppe/vänster hi, mörk inre kant nere/höger lo
function plate(P, x, y, w, h, r, o) {
  const I = (a, b) => inRR(a, b, x, y, w, h, r);
  const E = (a, b) => I(a, b) && !(I(a - 1, b) && I(a + 1, b) && I(a, b - 1) && I(a, b + 1));
  for (let py = y; py < y + h; py++) for (let px = x; px < x + w; px++) {
    if (!I(px, py)) continue;
    let c = o.f;
    if (E(px, py)) c = o.k;
    else if (o.hi != null && E(px, py - 1)) c = o.hi;
    else if (o.lo != null && E(px, py + 1)) c = o.lo;
    else if (o.hi != null && E(px - 1, py)) c = o.hi2 ?? o.hi;
    else if (o.lo != null && E(px + 1, py)) c = o.lo2 ?? o.lo;
    P.px(px, py, c);
  }
}
function sudd(P, x, y) { if (x >= 0 && y >= 0 && x < P.w && y < P.h) P.d[y * P.w + x] = -1; }
function stamp(dst, src, ox, oy) {
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = src.d[y * src.w + x]; if (c >= 0) dst.px(ox + x, oy + y, c); }
}
// fyra hörn: fn(x, y, sx, sy) med sx/sy = riktningen in mot mitten
function horn(w, h, inset, fn) {
  fn(inset, inset, 1, 1); fn(w - 1 - inset, inset, -1, 1); fn(inset, h - 1 - inset, 1, -1); fn(w - 1 - inset, h - 1 - inset, -1, -1);
}

// teckenkarta: en bokstav per färg
const L = {
  a: GRAS[0], b: GRAS[1], c: GRAS[2], d: GRAS[3], e: GRAS[4],
  t: TRA[0], u: TRA[1], v: TRA[2], w: TRA[3], x: TRA[4],
  s: STEN[0], S: STEN[1], z: STEN[2], Z: STEN[3], q: STEN[4],
  y: GUL[0], Y: GUL[1], o: GUL[2], O: GUL[3],
  r: ROD[0], R: ROD[1], m: ROD[2], M: ROD[3],
  l: BLA[0], L: BLA[1], n: BLA[2], N: BLA[3],
  i: PAL.vatten[0], I: PAL.vatten[1], k: PAL.vatten[2], K: PAL.vatten[3],
  W: PAL.vitt[0], V: PAL.vitt[1], B: PAL.vitt[2],
  p: PP[0], P: PP[1], f: PP[2], F: PP[3], Q: PP[4],
  A: PAL.lila[0], C: PAL.lila[1], D: PAL.lila[2], E: PAL.lila[3],
  1: PAL.sand[0], 2: PAL.sand[1], 3: PAL.sand[2], 4: PAL.sand[3],
  5: PAL.jord[0], 6: PAL.jord[1], 7: PAL.jord[2], 8: PAL.jord[3], 9: PAL.jord[4],
  J: PAL.hud[0][0], U: PAL.hud[0][1], T: PAL.hud[0][2],
  X: 0x3a2012, h: 0xffd080, g: 0xf6a040, G: 0xcc6c2a, 0: 0x96442a, H: 0xf8a8b8,
};
function karta(P, ox, oy, rows, pal = L) {
  for (let j = 0; j < rows.length; j++) { const r = rows[j];
    for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c != null) P.px(ox + i, oy + j, c); } }
}
const padRows = (rows, n) => { const w = n || Math.max(...rows.map((r) => r.length)); return rows.map((r) => r.padEnd(w, '.')); };
const rotCW = (rows) => { const g = padRows(rows), n = g.length, w = g[0].length; const out = [];
  for (let y = 0; y < w; y++) { let s = ''; for (let x = 0; x < n; x++) s += g[n - 1 - x][y]; out.push(s); } return out; };
const flipV = (rows) => rows.slice().reverse();
const flipH = (rows) => padRows(rows).map((r) => [...r].reverse().join(''));

// =====================================================================================================
// PANELER OCH KNAPPAR (9-delade). slice = samma mått på alla fyra sidor.
// Kanterna och mitten är enfärgade längs sin längd, så de kan både sträckas och upprepas.
// =====================================================================================================
function ammonit(P, x, y, sx, sy, c1, c2) { // liten fossilspiral 5×5, vänd in mot mitten
  const m = ['.###.', '#...#', '#.##.', '#....', '.####'];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (m[j][i] === '#') P.px(x + sx * i, y + sy * j, (i === 2 || i === 3) && j === 2 ? c2 : c1);
}
function knapp(ramp, down, blad) {
  const W = 16, H = 18, LIP = 2, P = Pix(W, H);
  const k = mix(mul(ramp[3], 0.5), PAL.kontur, 0.35);
  const y0 = down ? LIP : 0, fh = H - LIP;
  if (!down) { plate(P, 0, LIP, W, fh, 3, { k, f: ramp[3] }); plate(P, 0, 0, W, fh, 3, { k, f: ramp[1], hi: ramp[0], lo: ramp[2] }); }
  else plate(P, 0, LIP, W, fh, 3, { k, f: mix(ramp[1], ramp[2], 0.35), hi: ramp[2], lo: ramp[1], lo2: mix(ramp[1], ramp[2], 0.35) });
  const hi = down ? ramp[1] : ramp[0], lo = ramp[2];
  if (!down) { P.px(3, y0 + 3, hi); P.px(4, y0 + 3, hi); P.px(3, y0 + 4, hi); }
  if (blad) { // bladnerver i hörnen: huvudknappen är ett djungelblad
    P.px(W - 4, y0 + fh - 4, lo); P.px(W - 5, y0 + fh - 4, lo); P.px(W - 4, y0 + fh - 5, lo); P.px(W - 6, y0 + fh - 6, lo);
    P.px(W - 4, y0 + 3, lo); P.px(W - 5, y0 + 4, lo);
    P.px(3, y0 + fh - 4, down ? lo : hi); P.px(4, y0 + fh - 5, down ? lo : hi);
  }
  return { img: P.canvas(), slice: 6, lip: LIP };
}
const PANELS = {
  // pergament med fossilspiral i hörnen
  panel() {
    const W = 26, P = Pix(W, W);
    plate(P, 0, 0, W, W, 3, { k: KANT, f: PP[0], hi: 0xfffcf0, lo: PP[2] });
    P.rect(3, W - 3, W - 6, 1, PP[1]);
    const c = PP[2];
    P.rect(10, 4, W - 20, 1, c); P.rect(10, W - 5, W - 20, 1, c); P.rect(4, 10, 1, W - 20, c); P.rect(W - 5, 10, 1, W - 20, c);
    horn(W, W, 3, (x, y, sx, sy) => { ammonit(P, x, y, sx, sy, PP[3], PP[4]); P.px(x + sx * 6, y + sy, c); P.px(x + sx, y + sy * 6, c); });
    return { img: P.canvas(), slice: 10 };
  },
  // mörkt trä med små benvita hörnbeslag (klor)
  panel_dark() {
    const W = 22, P = Pix(W, W);
    plate(P, 0, 0, W, W, 3, { k: 0x3a2012, f: TRA[3], hi: TRA[2], lo: TRA[4] });
    const c = mul(TRA[3], 0.84);
    P.rect(8, 3, W - 16, 1, c); P.rect(8, W - 4, W - 16, 1, c); P.rect(3, 8, 1, W - 16, c); P.rect(W - 4, 8, 1, W - 16, c);
    horn(W, W, 3, (x, y, sx, sy) => { P.px(x, y, VIT); P.px(x + sx, y, VIT); P.px(x, y + sy, PAL.vitt[1]); P.px(x + sx * 2, y, PAL.vitt[2]); P.px(x, y + sy * 2, PAL.vitt[2]); P.px(x + sx, y + sy, mul(TRA[3], 0.7)); });
    return { img: P.canvas(), slice: 8 };
  },
  // träband för rubriker: planka med läpp, spik och ett målat blad i varje ände
  band() {
    const W = 24, H = 16, P = Pix(W, H), k = 0x4a2a14;
    plate(P, 0, 2, W, H - 2, 3, { k, f: TRA[3] });
    plate(P, 0, 0, W, H - 2, 3, { k, f: TRA[1], hi: TRA[0], lo: TRA[2] });
    for (const sx of [1, -1]) { const x = sx > 0 ? 3 : W - 4;
      P.px(x, 3, TRA[4]); P.px(x, 4, TRA[2]);                                   // spik
      P.px(x + sx, 7, GRAS[1]); P.px(x + sx * 2, 6, GRAS[0]); P.px(x + sx * 2, 7, GRAS[2]); P.px(x + sx * 3, 6, GRAS[1]); P.px(x, 8, GRAS[3]); // blad
      P.px(x + sx * 2, 10, TRA[2]); P.px(x + sx * 3, 10, TRA[2]);                 // ådring
    }
    return { img: P.canvas(), slice: 7, lip: 2 };
  },
  btn_green: () => knapp([GRAS[0], GRAS[1], GRAS[2], GRAS[3]], false, true),
  btn_green_down: () => knapp([GRAS[0], GRAS[1], GRAS[2], GRAS[3]], true, true),
  btn_yellow: () => knapp(GUL, false), btn_yellow_down: () => knapp(GUL, true),
  btn_red: () => knapp(ROD, false), btn_red_down: () => knapp(ROD, true),
  btn_blue: () => knapp(BLA, false), btn_blue_down: () => knapp(BLA, true),
  // flik: sitter ovanpå en panel, öppen nedåt. tab = vilande (lägre, mörkare), tab_on = vald
  tab() {
    const W = 18, H = 14, P = Pix(W, H);
    plate(P, 0, 2, W, H + 4, 3, { k: KANT, f: PP[2], hi: PP[1], lo: PP[3] });
    P.rect(1, H - 1, W - 2, 1, PP[3]);
    return { img: P.canvas(), slice: 6 };
  },
  tab_on() {
    const W = 18, H = 14, P = Pix(W, H);
    plate(P, 0, 0, W, H + 6, 3, { k: KANT, f: PP[0], hi: 0xfffcf0, lo: PP[2] });
    P.px(3, 3, PP[3]); P.px(4, 3, PP[3]); P.px(3, 4, PP[3]); P.px(W - 4, 3, PP[3]); P.px(W - 5, 3, PP[3]); P.px(W - 4, 4, PP[3]);
    return { img: P.canvas(), slice: 6 };
  },
  // insänkt ruta i pergamentet
  slot() {
    const W = 16, P = Pix(W, W);
    plate(P, 0, 0, W, W, 2, { k: PP[4], f: PP[1], hi: PP[3], lo: PP[0] });
    horn(W, W, 2, (x, y) => P.px(x, y, PP[2]));
    return { img: P.canvas(), slice: 5 };
  },
  // gräddvit pratbubbla / tipsruta
  tooltip() {
    const W = 16, P = Pix(W, W);
    plate(P, 0, 0, W, W, 3, { k: TRA[3], f: VIT, hi: 0xffffff, lo: PAL.vitt[1] });
    return { img: P.canvas(), slice: 5 };
  },
  bar_bg() {
    const P = Pix(12, 8);
    plate(P, 0, 0, 12, 8, 2, { k: 0x3a2012, f: 0x6a3e24, hi: 0x56321e, lo: TRA[3] });
    return { img: P.canvas(), slice: 3 };
  },
};
for (const [n, r] of [['bar_fill', [GRAS[0], GRAS[1], GRAS[3]]], ['bar_fill_yellow', [GUL[0], GUL[1], GUL[2]]], ['bar_fill_red', [ROD[0], ROD[1], ROD[2]]], ['bar_fill_blue', [BLA[0], BLA[1], BLA[2]]]])
  PANELS[n] = () => { const P = Pix(6, 6); P.rect(0, 0, 6, 6, r[1]); P.rect(0, 0, 6, 1, r[0]); P.rect(0, 5, 6, 1, r[2]); P.px(0, 0, r[1]); P.px(5, 0, r[1]); return { img: P.canvas(), slice: 2 }; };

export const PANEL_NAMES = Object.keys(PANELS);
export function panel(name) {
  if (!PANELS[name]) { console.warn('ui.panel: okänt namn', name); name = 'panel'; }
  return cached('ui:panel:' + name, PANELS[name]);
}
// ritar en 9-delad panel i valfri storlek (minst 2×slice åt varje håll)
export function drawPanel(ctx, name, x, y, w, h) {
  const { img, slice: s } = panel(name), iw = img.width, ih = img.height;
  x = Math.round(x); y = Math.round(y); w = Math.max(2 * s, Math.round(w)); h = Math.max(2 * s, Math.round(h));
  const cw = iw - 2 * s, ch = ih - 2 * s, mw = w - 2 * s, mh = h - 2 * s;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, s, s, x, y, s, s); ctx.drawImage(img, iw - s, 0, s, s, x + w - s, y, s, s);
  ctx.drawImage(img, 0, ih - s, s, s, x, y + h - s, s, s); ctx.drawImage(img, iw - s, ih - s, s, s, x + w - s, y + h - s, s, s);
  if (mw > 0) { ctx.drawImage(img, s, 0, cw, s, x + s, y, mw, s); ctx.drawImage(img, s, ih - s, cw, s, x + s, y + h - s, mw, s); }
  if (mh > 0) { ctx.drawImage(img, 0, s, s, ch, x, y + s, s, mh); ctx.drawImage(img, iw - s, s, s, ch, x + w - s, y + s, s, mh); }
  if (mw > 0 && mh > 0) ctx.drawImage(img, s, s, cw, ch, x + s, y + s, mw, mh);
}

// =====================================================================================================
// IKONER 16×16. Kartorna ritas med 1 bildpunkts marginal så att sel-out-konturen får plats.
// =====================================================================================================
const ICONS = {};
const I = (name, rows, pal, ox = 1, oy = 1) => { ICONS[name] = (P) => karta(P, ox, oy, rows, pal || L); };
const F = (name, fn) => { ICONS[name] = fn; };

I('coin', ['...yyyyyy...', '.yyYYYYYYo..', '.yYYooooYYo.', 'yYYoYYYYoYYo', 'yYYoYyYYoYYo', 'yYYoYyYYoYYo', 'yYYoYyYYoYYo', 'yYYoYYYYoYYo', 'yYYoYYYYoYYo', '.oYYooooYYO.', '.ooYYYYYYOO.', '...oooOOO...'], null, 2, 2);
I('amber', ['.....hh.....', '....hhgg....', '....hggG....', '...hhgggG...', '...hgyggG...', '..hhgyXggG..', '..hggXXXgG..', '..hgggXggG0.', '..hgggggGG0.', '..gGggggG00.', '...GGGGG00..', '....0000....'], null, 2, 2);
I('egg', ['....WWW....', '...WWWWV...', '..WWWbWVV..', '..WWWWWVV..', '.WWbWWWWVV.', '.WWWWWWbVV.', '.WWWWWWWVVB', '.WbWWWWVVVB', '.WWWWbWVVVB', '.WWWWWVVVBB', '..VWWVVVBB.', '...VVVBBB..'], null, 2, 2);
const DINO = ['....bbbbbb....', '...baaaaaab...', '..baaaWXaaabb.', '..baaaXXaaaaab', '..baaaaaaaaXab', '..baaaaaaaaaab', '..bbaaaaWaWaWb', '..bcbbccccccc.', '..bbbaaaaab...', '..bbbccccc....', '.bbbbb........', 'bbbbc.........'];
I('dino', DINO, null, 1, 2);
I('mutant', ['.y..........y.', 'yWy.CCCCCC....', '.y.CAAAAAAC...', '..CAAAyaAAACC.', '..CAAAaaAAAAAC', '..CAAAAAAAAEAC', '..CAAAAAAAAAAC', '..CCAAAAWAWAWC', '..CDCCDDDDDDD.', '..CCCAAAAAC.y.', '..CCCDDDDD.yWy', '.CCCCC......y.', 'CCCCD.........'], { ...L, a: 0xb8ff70 }, 1, 1);
I('build', ['..zsssssssz...', '.zsSSSSSSSSZ..', '.zSSSSSSSSZZ..', '.zSZZZZZZZZZ..', '..ZZZtuvZZZ...', '.....tuv......', '.....tuv......', '.....tuv......', '.....tuv......', '.....tuv......', '.....tuv......', '.....uvw......']);
I('path', ['.bbb22222bbb.', 'bbb2212222bbb', 'bbc22222122cb', 'bb2122222222b', 'bbc2222212cbb', 'bbb22122222bb', 'bb22222222cbb', 'bbc212222122b', 'bbb22222212bb', 'bcb2222222cbb', 'bbb2212222bbb', '.bb22222122b.'], null, 1, 2);
I('fence', ['.tu......tu...', '.tuv.....tuv..', '.tuv.....tuv..', 'ttuuuuuuutuuuv', 'uuuvvvvvvuuvvw', '.tuv.....tuv..', '.tuv.....tuv..', 'ttuuuuuuutuuuv', 'uuuvvvvvvuuvvw', '.tuv.....tuv..', '.tuv.....tuv..', '.uvw.....uvw..']);
I('trough', ['....a..ab.....', '..abbabbbab...', '.abbcbabbcbba.', 'ttttttttttttuu', 'tuuuuuuuuuuuvw', '.uvvvvvvvvvvw.', '.uvvvvvvvvvvw.', '..wwwwwwwwww..', '..vw......vw..', '..vw......vw..'], null, 1, 3);
I('nest', ['....WW..WW....', '...WWWVWWWV...', '...WbWVWWbV...', '.v.WWWVWWWV.v.', 'uvwvWVvwVVwvuw', '.uvwuvwuvwuvw.', '.vuvwvuwvwvuw.', '..wvuwvwuvww..', '...wwwwwwww...'], null, 1, 3);
I('tree', ['....aaaaa.....', '..aabbbbbbb...', '.aabbabbbbcc..', '.abbbbbbbbbcc.', 'abbabbbbbcbccd', 'abbbbbbcbbbccd', '.bbbbcbbbbccd.', '.bcbbbbbcccdd.', '..ccccvcccdd..', '....dvuwd.....', '.....uvw......', '.....uvw......', '....uuvww.....']);
I('tree_conifer', ['......a.......', '.....abc......', '.....bbc......', '....abbcc.....', '...abbbccd....', '....bbccd.....', '...abbbccd....', '..abbbbcccd...', '...bbcccdd....', '..abbbbcccd...', '.abbbbbccccd..', '..ccccvwddd...', '......vw......', '......vw......']);
I('tree_palm', ['..aab...baa...', '.abbbb.bbbbc..', 'abbccbbbccbbc.', 'ab..cbvbc..bc.', 'a...bcvcb...c.', '...ab.uv.bc...', '...b..uv..c...', '......uv......', '.....tuv......', '.....uvw......', '....tuv.......', '....uvw.......', '...tuvw.......']);
I('fern', ['......a.......', '.a...ab....a..', '.ba..bb...ab..', '..bb.bc..bb...', 'a..bbbc.bbc..a', 'ba..bbcbbc..ab', '.bb..bcbc..bb.', '..bbbbccbbbc..', '....bbccbc....', '..abbbccbbba..', '.bb..bcc..bbc.', '......cd......'], null, 1, 2);
I('bush', ['....aab.......', '..aabbbbaab...', '.abbbbbbbbbc..', '.abbRbbbbbbcc.', 'abbbbbbbRbbbcd', 'abbbbbbbbbbccd', 'abRbbbbcbbbccd', '.bbbbcbbbbccd.', '.bcbbbbbRccdd.', '..ccccccccdd..'], null, 1, 3);
I('rock', ['.....sss......', '...sssSSSz....', '..ssSSSSSSz...', '.ssSSSSzSSzz..', '.sSSSSSSSSzZ..', 'sSSSzSSSSzzZZ.', 'sSSSSSSSzzZZZ.', '.SzzzzzzzZZZ..', '..ZZZZZZZZZ...'], null, 1, 4);
I('rock_big', ['.....sss......', '...sssSSSs....', '..ssSSSSSSz...', '.ssSSSSSSSzz..', '.sSSSSzSSSzZ..', '.sSSSSSSSSzZss', 'sSSSzSSSSzzsSS', 'sSSSSSSSzzZsSz', 'sSSSSSSzzZZSzZ', '.SzzzzzzZZzzZ.', '..ZZZZZZZZZZ..'], null, 1, 3);
I('cactus', ['.....abc......', '....abbcc.....', '....abbcc.b...', '.a..abbcc.bc..', '.bc.abbcc.bc..', '.bc.abbccbbc..', '.bbcabbcccc...', '..bbbbbcc.....', '....abbcc.....', '....abbcc.....', '....abbcc.....', '...2222333....'], null, 1, 2);
I('flowers', ['..R.....y.....', '.RyR...yoy....', '..R..H..y.....', '..c.HyH.c.....', '..c..H..c..l..', '.bc..c.bc.lyl.', '..cb.c..c..l..', '..c..cb.cb.c..', '.bcb.c..c.bc..', '..c..c..c..c..'], null, 1, 3);
I('kiosk', ['.RRWWRRWWRRWW.', 'RRWWRRWWRRWWRR', 'RWWRRWWRRWWRRW', 'mVVmmVVmmVVmmV', '.uxxxxxxxxxxu.', '.uxxYxxRxxbxu.', '.uxYYxRRxbbxu.', '.tttttttttttt.', '.uvvvvvvvvvvu.', '.uvuvvvvvvuvu.', '.uvvvvvvvvvvu.', '.wwwwwwwwwwww.'], null, 1, 2);
I('drink', ['........RR....', '.......RR.....', '......RR......', '..WWWWRRWWW...', '..VVVVVVVVB...', '...RRRRRRm....', '...RRWRRRm....', '...RWRRRRm....', '...RRRRRRm....', '....RRRRm.....', '....RRRRm.....', '....mmmmM.....'], null, 1, 2);
I('icecream', ['.....HHH......', '....HHHHr.....', '...HWHHHHr....', '...HHHHHHr....', '..WWWWWWWV....', '..WWWWWVVV....', '...2323232....', '...3232323....', '....23232.....', '....32323.....', '.....232......', '.....323......', '......3.......'], { ...L, r: 0xe07890 }, 2, 1);
I('gift_shop', ['....Q....Q....', '...Q.QQQQ.Q...', '...Q......Q...', '.RRRRRRRRRRRR.', '.RRRRRRRRRRRm.', '.RRRRbbbRRRRm.', '.RRRbabbbRRRm.', '.RRRbbXbbbRRm.', '.RRRbbbbbWRRm.', '.RRRRbbbbRRRm.', '.RRRRRRRRRRmm.', '.mmmmmmmmmmmM.'], null, 1, 2);
I('xmas', ['......Y.......', '.....YoY......', '......b.......', '.....bbc......', '....bRbcc.....', '.....bbc......', '....bbbYc.....', '...bRbbbcc....', '....bbbcc.....', '...bbbbRcc....', '..bYbbbbccc...', '......uv......'], null, 1, 2);
I('gift', ['...YY....YY...', '..YooY..YooY..', '...YYoYYoYY...', '.RRRRRYYRRRRR.', '.RRRRRYYRRRRm.', '.mmmmmoommmmM.', '..RRRRYYRRRm..', '..RRRRYYRRRm..', '..RRRRYYRRRm..', '..RRRRYYRRRm..', '..RRRRYYRRRm..', '..mmmmoommmM..'], null, 1, 2);
I('shop', ['zz............', '.zz...........', '..zSSSSSSSSSS.', '..zSzSzSzSzSz.', '...zSzSzSzSz..', '...zSSSSSSSz..', '....zzzzzzz...', '....z.........', '....zzzzzzzz..', '...ZZ.....ZZ..', '...ZZ.....ZZ..'], null, 1, 3);
I('bin', ['....zzzzzz....', '..SSSSSSSSSS..', '..zzzzzzzzzz..', '...bbbbbbbc...', '...babbbbcc...', '...babcbcbc...', '...babcbcbc...', '...babcbcbc...', '...babcbcbc...', '...babcbcbc...', '...bbbbbbcc...', '....cccccc....'], null, 1, 2);
I('bench', ['.tttttttttttt.', '.uuuuuuuuuuuv.', '..............', '.tttttttttttt.', '.uuuuuuuuuuuv.', '.Z..........Z.', 'tttttttttttttu', 'uvvvvvvvvvvvvw', '.Z..........Z.', '.Z..........Z.', '.Zq........Zq.'], null, 1, 3);
I('bench_roof', ['..RRRRRRRRRR..', '.rRRRRRRRRRRR.', 'rRRmRRRmRRRmRR', 'MMMMMMMMMMMMMM', '.u..........w.', '.u.tttttttt.w.', '.u.uuuuuuuvvw.', '.u..........w.', '.utttttttttttw', '.uvvvvvvvvvvvw', '.uZ........Zw.', '.uZ........Zw.'], null, 1, 2);
I('toilet', ['..WWWWW.......', '..WVVVB.......', '..WVVVB.......', '..WVVVB.......', '..WVVVB.......', '..WWWWWWWWWW..', '..WiiiiiiiVB..', '..VWWWWWWWVB..', '...VVVVVVVB...', '....VVVVBB....', '....WVVB......', '...WWVVBB.....', '...VVVVBBB....'], null, 1, 2);
I('lamp', ['.....ZZZZ.....', '....ZqqqqZ....', '....ZyyYYZ....', '....ZyyYYZ....', '....ZyYYoZ....', '.....ZZZZ.....', '......zZ......', '......zZ......', '......zZ......', '......zZ......', '......zZ......', '.....zzZZ.....', '....zzZZZq....'], null, 1, 2);
I('jeep', ['..WcWcWcWcW...', '..z.3.3.3z....', '..z.J.J.Jzl...', '.1111111111111', '.2222222222222', '.ddddddddddddy', '.4222222222224', '..9X9....9X9..', '...9......9...'], null, 1, 3);
I('fountain', ['......i.......', '....i.I.i.....', '...i..I..i....', '...I.iIi.I....', '.....sSz......', '..i.sSSSz.i...', '.sssssSzzzzzz.', '.sIIiIIIIiIKz.', '.zkIIIIIIIIKZ.', '..zzzzzzzzzZ..', '...sSSSSSzZ...', '..ssSSSSSzzZ..'], null, 1, 2);
I('statue', ['......ssss....', '.....sSSqSz...', '.....sSSSSSz..', '.....sSSzzz...', '....sSSSz.....', '.s..sSSSSz....', '.zs.sSSSSz....', '..zsSSSSSz....', '...zSSzSSz....', '...sS..Sz.....', '..sssssssss...', '..sSSSSSSSz...', '..zzzzzzzzZ...'], null, 1, 2);
I('gate', ['...tttttttt...', '.ttuuuuuuuutt.', 'tuuvvWvvWvvuuv', 'tuvvWWvvWWvvuv', 'tuv........vuw', 'tuv........vuw', 'suz........suz', 'sSz........sSz', 'sSz........sSz', 'sSz........sSz', 'sSz........sSz', 'zzZ........zzZ'], null, 1, 2);
I('hatchery', ['.....iiii.....', '...iiIIIIkk...', '..iIIiIIIIkk..', '.iIIiIIIIIIkk.', '.iIIIIWWIIIkk.', '.iIIIWWWVIIkk.', '.IIIIWbWVIIkK.', '.IIIIWWVVIIkK.', '.IIIIIVVIIIkK.', 'ssssssssssssss', 'sSSSSSSSSSSSSz', 'zzzzzzzzzzzzzZ'], null, 1, 2);
I('lab', ['.....WWWW.....', '.....iIIk.....', '......Ik......', '......Ik......', '.....iIIk.....', '.....iIIk.....', '....iIIIIk....', '...iIaabIIk...', '...iaabbbck...', '..iaabWbbbck..', '..iabbbbWbck..', '..ibbbbbbcck..', '...kkkkkkkk...'], null, 1, 2);
I('research', ['......ZZ......', '.....ZZzz.....', '....ZzzSz.....', '...ZzSSz......', '..ZzSSz.......', '..zSSz..ZZ....', '...zz..ZzZ....', '...ii...zZ....', '..ZZZZ..zZ....', '........zZ....', '..ZZZZZZZZ....', '.ZzzzzzzzzZ...', '.ZZZZZZZZZZ...'], null, 2, 2);
I('book', ['..ccccccccc...', '.cbbbbbbbbbd..', '.cbbbbbbbbbdW.', '.cbbyyyybbbdW.', '.cbybbbbybbdW.', '.cbybyybybbdW.', '.cbybybbbbbdW.', '.cbybbyyybbdW.', '.cbbyyyybbbdW.', '.cbbbbbbbbbdW.', '.cddddddddddW.', '..WWWWWWWWWWV.', '...VVVVVVVVV..'], null, 1, 2);
I('settings', ['.....SSS.....', '..S..SSz..S..', '.SSSSSSSSSSz.', '..SSSSSSSSz..', '..SSSzzzSSz..', 'SSSSz...zSSSz', 'SSSSz...zSSSz', 'zzSSz...zSSzz', '..SSSsssSSz..', '..SSSSSSSSz..', '.SSzzSSzzSSz.', '..z..SSz..z..', '.....zzz.....'], null, 2, 2);
I('close', ['.RR........RR.', '.RRR......RRm.', '..RRR....RRm..', '...RRR..RRm...', '....RRRRRm....', '.....RRRm.....', '....RRRRRm....', '...RRRmmRRm...', '..RRRm..mRRm..', '.RRRm....mRRm.', '.mmm......mmm.'], null, 1, 3);
const STAR = ['......y......', '......yY.....', '.....yYY.....', '.....yYYo....', 'yyyyyYYYYoooo', '.yYYYYYYYYYo.', '..yYYYYYYYo..', '...yYYYYYo...', '...yYYYYYo...', '..yYYYoYYYo..', '..yYYo.oYYo..', '.yYo.....oYo.', '.yo.......oo.'];
I('star', STAR, null, 2, 2);
I('star_empty', STAR, { y: PP[2], Y: PP[3], o: PP[4] }, 2, 2);
I('heart', ['..rRR...rRR...', '.rRRRR.RRRRm..', 'rRWRRRRRRRRRm.', 'rRWRRRRRRRRRm.', 'rRRRRRRRRRRRm.', '.RRRRRRRRRRm..', '..RRRRRRRRm...', '...RRRRRRm....', '....RRRRm.....', '.....RRm......', '......m.......'], null, 2, 3);
I('trash', ['.....zzzz.....', '....sSSSSz....', '....RRRRRm....', '...RRWRRRm....', '...RRWWRRm....', '...RRRRRRm..V.', '...mRRRRmm.VVB', '...RRRRRRmVWVB', '....sSSSz..VVB', '............B.'], null, 1, 3);
I('lock', ['....zzzzz.....', '...zSSSSSz....', '..zSz...zSz...', '..zS.....Sz...', '..zS.....Sz...', '.yYYYYYYYYYo..', '.yYYYYYYYYYo..', '.yYYYXXYYYYo..', '.yYYYXXYYYYo..', '.yYYYYXYYYYo..', '.yYYYYYYYYYo..', '.ooooooooooO..'], null, 2, 2);
I('check', ['...........aa.', '..........aab.', '.........aabc.', '........aabc..', '.aa....aabc...', '.aab..aabc....', '.caabaabc.....', '..caaabc......', '...cabc.......', '....cc........'], { ...L, a: GRAS[1], b: GRAS[2], c: GRAS[3] }, 1, 3);
const PIL = ['.....lL.....', '....lLLL....', '...lLLLLL...', '..lLLLLLLL..', '.lLLLLLLLLn.', 'lLLLLLLLLLLn', 'nnnlLLLLnnnn', '...lLLLLn...', '...lLLLLn...', '...lLLLLn...', '...lLLLLn...', '...nnnnnn...'];
I('arrow_up', PIL, null, 2, 2); I('arrow_right', rotCW(PIL), null, 2, 2);
I('arrow_down', flipV(PIL), null, 2, 2); I('arrow_left', flipH(rotCW(PIL)), null, 2, 2);
I('back', ['....L.........', '...LL.........', '..LLLLLLLL....', '.LLLLLLLLLL...', '..LLLnnnnLLL..', '...LL.....LLn.', '....L.....LLn.', '..........LLn.', '.........LLLn.', '....LLLLLLLn..', '....nnnnnnn...'], null, 1, 3);
I('hand', ['.....UU.......', '....UJJT......', '....UJJT......', '....UJJT......', '....UJJTUU....', '....UJJUJJTU..', '..UUUJJJJJUJT.', '.UJJUJJJJJJJT.', '.UJJJJJJJJJJT.', '..UJJJJJJJJJT.', '...UJJJJJJJT..', '....UJJJJJJT..', '....TTTTTTT...'], null, 1, 2);
I('music', ['......DDDDDD.', '......DCCCCD.', '......DDDDDD.', '......D....D.', '......D....D.', '......D....D.', '......D....D.', '...DDDD.DDDD.', '..DCCDD.DCCD.', '..DDDDD.DDDD.', '...DDD...DD..'], null, 1, 3);
I('sound', ['......S.......', '.....SS...Z...', '....SSS....Z..', '.SSSSSS.Z..Z..', '.sSSSSz..Z..Z.', '.sSSSSz..Z..Z.', '.SSSSSz..Z..Z.', '.zzzSSz.Z..Z..', '....SSz....Z..', '.....Sz...Z...', '......z.......'], null, 1, 3);
I('bell', ['......oo......', '.....yYYo.....', '....yYYYYo....', '...yYWYYYYo...', '...yYWYYYYo...', '...yYYYYYYo...', '...yYYYYYYo...', '..yYYYYYYYYo..', '.yYYYYYYYYYYo.', '.oooooooooooO.', '.....OYYO.....', '......OO......'], null, 1, 2);
I('camera', ['....zzz.......', '.ZZZZZZZZZZZ..', '.ZssssssssyZ..', '.ZsskkkkkssZ..', '.ZskkiiKkksZ..', '.ZskiiKKkksZ..', '.ZskkKKkkksZ..', '.ZsskkkkkssZ..', '.ZsssssssssZ..', '.ZZZZZZZZZZZ..'], null, 1, 3);
I('share', ['.....lL.......', '....lLLL......', '...lLLLLL.....', '.....LL.......', '.....LL.......', '.LLL.LL.LLL...', '.LL..LL..LL...', '.LL......LL...', '.LL......LL...', '.LL......Ln...', '.LLLLLLLLLn...', '.nnnnnnnnnn...'], null, 2, 2);
I('more', ['.ZZ...ZZ...ZZ.', 'ZzzZ.ZzzZ.ZzzZ', 'ZzzZ.ZzzZ.ZzzZ', '.ZZ...ZZ...ZZ.'], { ...L, Z: TRA[3], z: TRA[2] }, 1, 6);
I('menu', ['tttttttttttt', 'uuuuuuuuuuuv', 'wwwwwwwwwwww', '............', 'tttttttttttt', 'uuuuuuuuuuuv', 'wwwwwwwwwwww', '............', 'tttttttttttt', 'uuuuuuuuuuuv', 'wwwwwwwwwwww'], null, 2, 3);
// spaden: utgrävningarna (rapport 2, r2s1)
// läktaren (r2s5): blåvitt tak, tre bänkrader i trä
I('stand', ['......M.......', '......Mrr.....', '......M.......', 'LLWWLLWWLLWWLL', 'nnVVnnVVnnVVnn', '.w..........w.', '.wtttttttttww.', '.wuuuuuuuuuvw.', '.wvvvvvvvvvvw.', 'tttttttttttttw', 'uuuuuuuuuuuuuv', 'vvvvvvvvvvvvvw', '.w..........w.'], null, 1, 2);
I('dig', ['..........ttu.', '.........tuuv.', '..........uv..', '.........uv...', '........uv....', '.......uv.....', '..sss.uv......', '.sSSSsv.......', '.sSSSSz.......', '.sSSSZz.......', '.sSSZZ.W.....W', '..zZZ...WWWWV.', '.......W.....V'], null, 1, 1);
I('trophy', ['.yYYYYYYYYYo..', 'yyYYYYYYYYYoo.', 'y.yYWYYYYYo.o.', 'y.yYWYYYYYo.o.', '.yyYYYYYYYoo..', '...yYYYYYo....', '....yYYYo.....', '.....YYo......', '.....YYo......', '....yYYYo.....', '...vvvvvvw....', '...vuuuuvw....'], null, 2, 2);
I('map', ['.pppp.....ppp.', '.ppppFpppFppp.', '.pbbpFpppFpIp.', '.pbbpFp7pFIIp.', '.ppp7F7p7Fppp.', '.pp7pFpppF7pp.', '.p7ppFpppFp7p.', '.pppRFRppFppp.', '.ppppRpppFppp.', '.pppRFRppFppp.', '.ppppFppp.ppp.', '.....Fppp.....'], null, 1, 3);
I('bulldoze', ['......YYYYY...', '......YiiYo...', '......YiiYo...', '.z....YYYYo...', '.zz.YYYYYYYoo.', '.zSzYYYYYYYYo.', '.zSzYYoYYYYYo.', '.zSzZZZZZZZZZ.', '.zSzZqZqZqZqZ.', '.zzzZZZZZZZZZ.'], null, 1, 3);
I('calendar', ['..Z......Z....', '.RRRRRRRRRRR..', '.RRRRRRRRRRm..', '.WWWWWWWWWWV..', '.WzWzWzWzWWV..', '.WWWWWWWWWWV..', '.WzWzWRWzWWV..', '.WWWWWWWWWWV..', '.WzWzWzWWWWV..', '.WWWWWWWWWWV..', '.VVVVVVVVVVB..'], null, 2, 3);
I('fire', ['......R.......', '.....RR.......', '.....RRR..R...', '....RRgR.RR...', '...RRggRRRR...', '..RRgggggRRR..', '..RggYYgggRR..', '.RRgYYYYggRR..', '.RRgYyyYYgRR..', '.RRgYyyyYgRm..', '..RggYyyYgRm..', '...mggYYgmm...', '....mmmmm.....'], null, 1, 2);
I('crown', ['.y....y....y..', '.Yo..yYo..yY..', '.YYo.YYYo.YYo.', '.YYYYYYYYYYYo.', '.YYYYYYYYYYYo.', '.YRYYYlYYYRYo.', '.YYYYYYYYYYYo.', '.oooooooooooO.'], null, 1, 4);
I('hourglass', ['.vvvvvvvvvv...', '.uttttttttv...', '..iWWWWWWi....', '..i222222i....', '...i2222i.....', '....i22i......', '.....i2i......', '....i.2i......', '...i..2.i.....', '..i..222.i....', '..i.22222i....', '.uttttttttv...', '.vvvvvvvvvw...'], null, 2, 2);
I('land', ['.....tttttt...', '.....tWWWWu...', '.....tWbWWu...', '.....tuuuuu...', '.......uv.....', '.aabbbbuvbbbb.', 'aabbabbuvbbbbc', 'abbbbbbbbbabbc', 'abbabbbbbbbbbc', 'abbbbbbabbbbcc', '.cccccccccccc.', '.566666666667.'], null, 1, 2);
I('rating', ['....LLLLL.....', '..LLlllllLL...', '.LLllyllllLn..', '.LllyYYllllLn.', '.LlyYYYYYllLn.', '.LllYYYYlllLn.', '.LllYoYollLLn.', '..LLlllllLLn..', '...LLLLLLLn...', '...RR...RR....', '..RRm...RRm...', '..Rm.....Rm...'], null, 1, 2);
I('warning', ['......YY......', '.....YYYo.....', '.....YYYo.....', '....YYXXYo....', '....YYXXYo....', '...YYYXXYYo...', '...YYYXXYYo...', '..YYYYXXYYYo..', '..YYYYYYYYYo..', '.YYYYYXXYYYYo.', '.YYYYYYYYYYYo.', '.oooooooooooO.'], null, 1, 2);
I('cam', ['....ZZZZ......', '.ZZZZZZZZZZZZ.', '.ZSSSSSSSSSYZ.', '.ZSSSzzzzSSSZ.', '.ZSSzIiIkzSSZ.', '.ZSSziIIkzSSZ.', '.ZSSzIIkkzSSZ.', '.ZSSSzzzzSSSZ.', '.ZzzzzzzzzzzZ.', '.qqqqqqqqqqqq.'], null, 1, 3);
I('flag', ['..zRRR........', '..zRRRRRR.....', '..zRRRRRRRRR..', '..zRRRRRRRRm..', '..zRRRRRRmm...', '..zRRRmmm.....', '..zmmm........', '..z...........', '..z...........', '..z...........', '..z...........', '.zzZ..........'], null, 2, 2);
I('food_fern', ['........ab....', '......aabbc...', '....aabbbbc...', '...abbbcbbc...', '..abbbcbbbc...', '..abbcbbbcc...', '.abbcbbbbc....', '.abcbbbbcc....', '.acbbbccc.....', '.cbbccc.......', '.wc...........', 'w.............'], null, 2, 2);
I('food_fruit', ['.......c..a...', '......c.ab....', '....RRcRRb....', '...rRRRRRRR...', '..rRWRRRRRRm..', '..rRWRRRRRRm..', '..RRRRRRRRRm..', '..RRRRRRRRRm..', '..RRRRRRRRmm..', '...RRRRRRmm...', '....mmmmmm....'], null, 1, 2);
I('food_meat', ['....mmmmmm....', '...mRRRRRRm...', 'W.mRRrrRRRRm.W', 'WWmRrRRRRRRmWW', '.WVRRRRRRRRVW.', 'WWmRRRRRRRRmWV', 'W.mRRRRRRRRm.V', '...mRRRRRRm...', '....mmmmmm....'], null, 1, 3);
I('food_fish', ['....kkkkk....k', '..kkIIIIIkk.kK', '.kIIXIIIIIIkKk', '.kIIIIIiIIIIkK', '.kiiiiiiiiiikK', '..kiiiiiikk.kK', '....kkkkk....k'], null, 1, 5);
I('food_bugs', ['..q........q..', '...q.ZZZZ.q...', '....ZqZZqZ....', '..q.RRmRRm.q..', '...RRRmRRRm...', '.qRRXRmRXRRmq.', '..RRRRmRRRRm..', '..RRRRmRRRRm..', '.qRXRRmRRXRmq.', '...RRRmRRRm...', '....RRmRRm....'], null, 1, 3);
I('info', ['....LLLL....', '..LLlllLLL..', '.LllLWWLLLL.', '.LlLLWWLLLn.', 'LlLLLLLLLLLn', 'LlLLWWWLLLLn', 'LLLLLWWLLLLn', 'LLLLLWWLLLLn', '.LLLLWWLLLn.', '.LLLWWWWLLn.', '..LLLLLLnn..', '....nnnn....'], null, 2, 2);
I('plus', ['....aaaa....', '....abbc....', '....abbc....', '....abbc....', 'aaaaabbbaaaa', 'abbbbbbbbbbc', 'abbbbbbbbbbc', 'cccccbbccccc', '....abbc....', '....abbc....', '....abbc....', '....cccc....'], { a: GRAS[0], b: GRAS[1], c: GRAS[3] }, 2, 2);
I('minus', ['rrrrrrrrrrrr', 'rRRRRRRRRRRm', 'rRRRRRRRRRRm', 'mmmmmmmmmmmm'], null, 2, 6);
I('male', ['.......LLLLL', '.........LLL', '........LLnL', '.......LLn.L', '..LLLLLLn...', '.LLnnnLLL...', 'LLn....LLn..', 'LLn....LLn..', 'LLn....LLn..', '.LLL..LLLn..', '..LLLLLLn...', '...nnnnn....'], null, 2, 2);
I('female', ['...HHHHH...', '..HHrrrHH..', '.HHr...HHr.', '.HHr...HHr.', '.HHr...HHr.', '..HHH.HHHr.', '...HHHHHr..', '....HHrr...', '..HHHHHHH..', '..rrHHrrr..', '....HHr....', '....rrr....'], { H: 0xf07898, r: 0xc04870 }, 3, 2);
I('visit', ['......tu......', '......uv......', '.tttttttttt...', '.tuuuuuuuuut..', '.tuuuuuuuuuut.', '.tuuuuuuuuuv..', '.vvvvvvvvvv...', '......uv......', '......uv......', '......uv......', '......uv......', '....bbuvbb....', '...bcbuvbcb...'], null, 1, 2);

F('play', (P) => { for (let r = 0; r < 12; r++) { const n = Math.min(11, Math.min(r, 11 - r) * 2 + 2);
  for (let i = 0; i < n; i++) P.px(3 + i, 2 + r, i === 0 || r < 6 && i >= n - 2 && r < 5 ? GRAS[0] : r >= 6 && i >= n - 2 ? GRAS[3] : GRAS[1]); } });
F('pause', (P) => { for (const x of [3, 9]) { P.rect(x, 2, 4, 12, BLA[1]); P.rect(x, 2, 1, 12, BLA[0]); P.rect(x + 3, 2, 1, 12, BLA[2]); P.rect(x, 13, 4, 1, BLA[2]); P.rect(x, 2, 4, 1, BLA[0]); } });
F('speed', (P) => { for (const x0 of [1, 8]) for (let r = 0; r < 10; r++) { const n = Math.min(r, 9 - r) + 2;
  for (let i = 0; i < n; i++) P.px(x0 + i, 3 + r, i === 0 ? GUL[0] : r >= 5 && i >= n - 2 ? GUL[2] : GUL[1]); } });
function lupp(P, plus) {
  karta(P, 1, 1, ['....ZZZZZ.....', '..ZZiiiiiZZ...', '.ZiiWiiiiiiZ..', '.ZiWiiiiiiiZ..', 'ZiiiiiiiiiiiZ.', 'ZiiiiiiiiiiiZ.', 'ZiiiiiiiiiiiZ.', '.ZiiiiiiiiiZ..', '.ZiiiiiiiiiZ..', '..ZZiiiiiZZZ..', '....ZZZZZuvv..', '..........uvw.', '...........vw.']);
  P.rect(5, 6, 5, 1, BLA[3]); if (plus) P.rect(7, 4, 1, 5, BLA[3]);
}
F('zoom_in', (P) => lupp(P, true)); F('zoom_out', (P) => lupp(P, false));
F('move', (P) => {
  const c = BLA[1], l = BLA[0], d = BLA[2];
  P.rect(7, 1, 2, 14, c); P.rect(1, 7, 14, 2, c);
  for (let k = 0; k < 3; k++) { P.rect(7 - k, 1 + k, 2 + 2 * k, 1, k ? c : l); P.rect(7 - k, 14 - k, 2 + 2 * k, 1, k ? c : d); P.rect(1 + k, 7 - k, 1, 2 + 2 * k, k ? c : l); P.rect(14 - k, 7 - k, 1, 2 + 2 * k, k ? c : d); }
  P.rect(7, 7, 2, 2, l);
});
F('dna', (P) => { for (let y = 1; y < 15; y++) { const s = Math.sin((y - 1) * 0.62), a = Math.round(7.5 + 4.5 * s - 0.5), b = Math.round(7.5 - 4.5 * s - 0.5);
  if ((y - 1) % 3 === 1 && Math.abs(a - b) > 3) for (let x = Math.min(a, b) + 1; x < Math.max(a, b); x++) P.px(x, y, PAL.vitt[1]);
  const fram = Math.cos((y - 1) * 0.62) > 0;
  const A = () => { P.px(a, y, BLA[1]); P.px(a + 1, y, BLA[2]); }, B = () => { P.px(b, y, ROD[1]); P.px(b + 1, y, ROD[2]); };
  if (fram) { B(); A(); } else { A(); B(); } } });
function terr(P, bas, fn) {
  for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) { if ((x === 2 || x === 13) && (y === 2 || y === 13)) continue; P.px(x, y, fn(x, y) ?? bas); }
  P.rect(3, 2, 10, 1, mix(bas, 0xffffff, 0.25)); P.rect(3, 13, 10, 1, mul(bas, 0.8));
}
F('ter_grass', (P) => terr(P, GRAS[2], (x, y) => { const h = hash(x, y, 3); return h > 0.9 ? GRAS[0] : h > 0.78 ? GRAS[1] : h < 0.1 ? GRAS[3] : h > 0.74 && h < 0.76 ? GUL[0] : null; }));
F('ter_sand', (P) => terr(P, PAL.sand[1], (x, y) => { const h = hash(x, y, 5); return h > 0.86 ? PAL.sand[0] : h < 0.12 ? PAL.sand[2] : null; }));
F('ter_water', (P) => terr(P, PAL.vatten[2], (x, y) => ((y === 5 && x > 3 && x < 8) || (y === 8 && x > 7 && x < 12) || (y === 11 && x > 4 && x < 9)) ? PAL.vatten[0] : ((y === 6 && x > 4 && x < 7) || (y === 9 && x > 8 && x < 11)) ? PAL.vatten[1] : null));
F('ter_mud', (P) => terr(P, PAL.jord[3], (x, y) => { const h = hash(x, y, 9); return h > 0.88 ? PAL.jord[2] : h < 0.14 ? PAL.jord[4] : (y === 6 && x > 4 && x < 8) || (y === 10 && x > 7 && x < 11) ? PAL.jord[1] : null; }));
F('ter_rock', (P) => terr(P, STEN[2], (x, y) => (y === 6 || y === 10 || (x === 6 && y < 6) || (x === 9 && y > 6 && y < 10) || (x === 5 && y > 10)) ? STEN[3] : (y === 3 || y === 7 || y === 11) ? STEN[1] : null));

// personer: byst rakt framifrån
function byst(P, o) {
  const hud = PAL.hud[o.hud ?? 0], sk = o.troja, skD = mul(sk, 0.78);
  P.rect(3, 12, 10, 3, sk); P.rect(4, 11, 8, 1, sk); P.rect(11, 12, 2, 3, skD); P.rect(7, 10, 2, 2, hud[2]);
  P.rect(4, 4, 8, 7, hud[0]); sudd(P, 4, 10); sudd(P, 11, 10); P.rect(11, 5, 1, 5, hud[1]); P.rect(5, 10, 6, 1, hud[1]);
  P.rect(4, 3, 8, 2, o.har); P.px(4, 5, o.har); P.px(11, 5, o.har); sudd(P, 4, 3); sudd(P, 11, 3);
  P.px(6, 7, 0x3a2012); P.px(9, 7, 0x3a2012); P.px(5, 8, mix(hud[0], 0xf07898, 0.5)); P.px(10, 8, mix(hud[0], 0xf07898, 0.5)); P.px(7, 9, hud[2]); P.px(8, 9, hud[2]);
  if (o.hatt === 'keps') { const h = o.hattf, hd = mul(h, 0.75); P.rect(5, 1, 6, 1, h); P.rect(4, 2, 8, 2, h); P.rect(3, 4, 10, 1, hd); P.px(7, 2, VIT); P.px(8, 2, VIT); }
  if (o.hatt === 'safari') { const h = o.hattf, hd = mul(h, 0.72); P.rect(5, 1, 6, 3, h); P.rect(5, 3, 6, 1, hd); P.rect(2, 4, 12, 1, h); P.rect(9, 4, 5, 1, hd); P.px(5, 1, mix(h, 0xffffff, 0.3)); }
  if (o.glas) { for (const x of [5, 7, 8, 10]) P.px(x, 7, STEN[3]); P.px(6, 7, PAL.vatten[0]); P.px(9, 7, PAL.vatten[0]); P.px(6, 6, STEN[3]); P.px(9, 6, STEN[3]); P.px(6, 8, STEN[3]); P.px(9, 8, STEN[3]); }
  if (o.rock) { P.rect(7, 12, 2, 3, BLA[1]); P.px(6, 12, PAL.vitt[2]); P.px(9, 12, PAL.vitt[2]); }
  if (o.kvast) { P.rect(14, 2, 1, 9, TRA[1]); P.rect(13, 11, 3, 3, GUL[1]); P.rect(13, 13, 3, 1, GUL[2]); P.rect(13, 10, 3, 1, TRA[3]); }
  if (o.band) { P.rect(4, 11, 8, 1, o.band); }
}
F('guest', (P) => byst(P, { troja: ROD[1], har: TRA[3], hatt: 'keps', hattf: BLA[1] }));
F('staff', (P) => byst(P, { troja: PAL.sand[2], har: TRA[4], hatt: 'safari', hattf: PAL.sand[1], band: ROD[1], hud: 2 }));
F('keeper', (P) => byst(P, { troja: GRAS[3], har: TRA[2], hatt: 'keps', hattf: GRAS[2] }));
F('janitor', (P) => byst(P, { troja: BLA[2], har: 0x3a2a22, hatt: 'keps', hattf: BLA[1], kvast: true, hud: 3 }));
F('guard', (P) => byst(P, { troja: BLA[3], har: TRA[3], hatt: 'keps', hattf: STEN[3], band: GUL[1], hud: 2 }));   // nattvakten (r2s3)
F('scientist', (P) => byst(P, { troja: VIT, har: STEN[1], glas: true, rock: true, hud: 1 }));
function mini(P, x, y, hud, har, troja) {
  P.rect(x, y + 6, 7, 3, troja); P.rect(x + 5, y + 6, 2, 3, mul(troja, 0.78)); P.rect(x + 1, y, 5, 6, hud[0]); P.rect(x + 5, y + 2, 1, 4, hud[1]);
  P.rect(x + 1, y, 5, 2, har); P.px(x + 1, y + 2, har); P.px(x + 2, y + 3, 0x3a2012); P.px(x + 4, y + 3, 0x3a2012);
}
F('friends', (P) => { mini(P, 8, 2, PAL.hud[2], TRA[4], BLA[1]); mini(P, 1, 5, PAL.hud[0], GUL[2], GRAS[2]); });

export const ICON_NAMES = Object.keys(ICONS);
export function icon(name) {
  return cached('ui:icon:' + name, () => {
    const P = Pix(16, 16);
    if (ICONS[name]) ICONS[name](P);
    else { console.warn('ui.icon: okänt namn', name); P.ram(3, 3, 10, 10, ROD[1]); P.linje(3, 3, 12, 12, ROD[1]); }
    P.kontur();
    return P.canvas();
  });
}

// =====================================================================================================
// PRATBUBBLOR 11×11
// =====================================================================================================
const BUBBLA = ['..#######..', '.#WWWWWWW#.', '#WWWWWWWWW#', '#WWWWWWWWW#', '#WWWWWWWWW#', '#WWWWWWWWW#', '#WWWWWWWWW#', '.#VVVVVVV#.', '..##VV###..', '...#V#.....', '....#......'];
const EMO = {
  heart: [2, ['.RR.RR.', 'RrRRRRR', 'RRRRRRm', '.RRRRm.', '..RRm..', '...m...']],
  angry: [2, ['.RR.RR.', '.R...R.', '.......', '.R...R.', '.RR.RR.']],
  fear: [1, ['...L...', '..LL..L', '.LlLL.L', '.LlLL..', '.LLLL.L', '..LL...']],
  zzz: [2, ['NNNN...', '..N....', '.N..NNN', 'NNNN.N.', '....NNN']],
  hungry: [1, ['..RRR..', '.RrRRR.', '.RRRRm.', '..RmW..', '....WW.', '.....V.']],
  happy: [2, ['.O...O.', 'O.O.O.O', '.......', 'O.....O', '.OOOOO.']],
  sad: [2, ['.N...N.', '.N...N.', '.....I.', '..NNN.I', '.N...N.']],
  trash: [1, ['..ZZZ..', 'ZZZZZZZ', '.zSzSz.', '.zSzSz.', '.zSzSz.', '.zzzzz.']],
  toilet: [1, ['nn.....', 'Ln.....', 'LLLLLL.', 'LiiiiL.', '.LLLL..', '..nn...']],
  money: [1, ['..OOO..', '.OyYYO.', 'OyYoYYO', 'OYYoYYO', '.OYYYO.', '..OOO..']],
  question: [1, ['..LLL..', '.L...L.', '....LL.', '...L...', '.......', '...L...']],
  exclaim: [1, ['...RR..', '...RR..', '...RR..', '...mm..', '.......', '...RR..']],
  music: [1, ['...DDDD', '...D..D', '...D..D', '.DDD.DD', '.DDDDDD', '..D..D.']],
  egg: [1, ['..FFF..', '.F1b1F.', 'F11111F', 'F1b12bF', 'F11122F', '.FFFFF.']],
  rain: [1, ['..zzz..', '.zSSSz.', 'zSSSSSz', '.zzzzz.', '.L.L.L.', 'L.L.L..']],   // regnskuren: blöt gäst
};
export const EMOTE_NAMES = Object.keys(EMO);
export function emote(name) {
  return cached('ui:emote:' + name, () => {
    const P = Pix(11, 11);
    karta(P, 0, 0, BUBBLA, { '#': TRA[3], W: VIT, V: PAL.vitt[1] });
    const e = EMO[name] || EMO.question;
    karta(P, 2, e[0], e[1]);
    return P.canvas();
  });
}

// =====================================================================================================
// TYPSNITT. small: versalhöjd 5, nederstapel 2, 2 rader ovanför för accenter. big: versalhöjd 7, fet, 3 rader ovanför.
// Glyferna är rader med # och . från versalhöjdens överkant, åtskilda med /.
// =====================================================================================================
const mir = (s) => { const r = s.split('/'), w = Math.max(...r.map((x) => x.length)); return r.map((x) => x ? [...x.padEnd(w, '.')].reverse().join('') : '').join('/'); };
const GS = {
  A: '.##./#..#/####/#..#/#..#', B: '###./#..#/###./#..#/###.', C: '.###/#.../#.../#.../.###', D: '###./#..#/#..#/#..#/###.',
  E: '####/#.../###./#.../####', F: '####/#.../###./#.../#...', G: '.###/#.../#.##/#..#/.###', H: '#..#/#..#/####/#..#/#..#',
  I: '###/.#./.#./.#./###', J: '..##/...#/...#/#..#/.##.', K: '#..#/#.#./##../#.#./#..#', L: '#.../#.../#.../#.../####',
  M: '#...#/##.##/#.#.#/#...#/#...#', N: '#..#/##.#/#.##/#..#/#..#', O: '.##./#..#/#..#/#..#/.##.', P: '###./#..#/###./#.../#...',
  Q: '.##./#..#/#..#/#.#./.#.#', R: '###./#..#/###./#.#./#..#', S: '.###/#.../.##./...#/###.', T: '#####/..#../..#../..#../..#..',
  U: '#..#/#..#/#..#/#..#/.##.', V: '#...#/#...#/.#.#./.#.#./..#..', W: '#...#/#...#/#.#.#/##.##/#...#', X: '#..#/#..#/.##./#..#/#..#',
  Y: '#...#/.#.#./..#../..#../..#..', Z: '####/...#/.##./#.../####',
  a: '/.###/#..#/#..#/.###', b: '#.../###./#..#/#..#/###.', c: '/.##/#../#../.##', d: '...#/.###/#..#/#..#/.###',
  e: '/.##./####/#.../.###', f: '.##/#../###/#../#..', g: '/.###/#..#/#..#/.###/...#/.##.', h: '#.../###./#..#/#..#/#..#',
  i: '#//#/#/#', j: '.#//.#/.#/.#/.#/#.', k: '#../#.#/##./#.#/#.#', l: '#/#/#/#/#',
  m: '/####./#.#.#/#.#.#/#.#.#', n: '/###./#..#/#..#/#..#', o: '/.##./#..#/#..#/.##.', p: '/###./#..#/#..#/###./#.../#...',
  q: '/.###/#..#/#..#/.###/...#/...#', r: '/#.#/##./#../#..', s: '/.###/##../..##/###.', t: '.#./###/.#./.#./..#',
  u: '/#..#/#..#/#..#/.###', v: '/#.#/#.#/#.#/.#.', w: '/#...#/#.#.#/#.#.#/.#.#.', x: '/#.#/.#./.#./#.#',
  y: '/#..#/#..#/#..#/.###/...#/.##.', z: '/####/..#./.#../####',
  0: '.##./#..#/#..#/#..#/.##.', 1: '.#./##./.#./.#./###', 2: '###./...#/.##./#.../####', 3: '###./...#/.##./...#/###.',
  4: '#..#/#..#/####/...#/...#', 5: '####/#.../###./...#/###.', 6: '.##./#.../###./#..#/.##.', 7: '####/...#/..#./.#../.#..',
  8: '.##./#..#/.##./#..#/.##.', 9: '.##./#..#/.###/...#/.##.',
  '.': '////#', ',': '////.#/#.', '!': '#/#/#//#', '?': '###./...#/.##.//.#..', ':': '/#///#', ';': '/.#///.#/#.',
  "'": '#/#', '"': '#.#/#.#', '’': '.#/#.', '‘': '#./.#', '”': '.#.#/#.#.', '“': '#.#./.#.#', '„': '////.#.#/#.#.', '‚': '////.#/#.',
  '-': '//###', '–': '//####', '—': '//######', '(': '.#/#./#./#./.#', '/': '..#/..#/.#./#../#..', '\\': '#../#../.#./..#/..#',
  '+': '/.#./###/.#.', '=': '/###//###', '%': '#.#/..#/.#./#../#.#', '&': '.#../#.#./.#../#.#./.#.#', '#': '.#.#./#####/.#.#./#####/.#.#.',
  '*': '#.#/.#./#.#', '«': '/.#.#/#.#./.#.#', '…': '////#.#.#', '<': '..#/.#./#../.#./..#', '_': '/////####', '×': '/#.#/.#./#.#',
  '·': '//#', '•': '/.#./###/.#.', '°': '.#./#.#/.#.', '[': '##/#./#./#./##', '@': '.###./#.###/#.#.#/#.##./.###.', '|': '#/#/#/#/#',
  '€': '..##/###./.#../###./..##', '$': '.###/#.#./.##./.#.#/###.', '£': '..##/.#../###./.#../####',
  '¿': '//.#.//.#./#../.##', '¡': '//#//#/#/#', '~': '//.#.#/#.#.',
  'ı': '/#/#/#/#', 'ß': '.##./#..#/#.#./#..#/#.#.', 'æ': '/##.##./..####/###.../######', 'Æ': '.####/#.#../####./#.#../#.###',
  'œ': '/.##.##./#..####/#..#.../.##.###', 'Œ': '.####/#.#../#.###/#.#../.####', 'ø': '/.###/#.##/##.#/###.', 'Ø': '.###./#..##/#.#.#/##..#/.###.',
  'ł': '.#./.##/##./.#./..#', 'Ł': '.#../.#.#/###./.#../.###', 'ď': '...#.#/.###.#/#..#../#..#../.###..', 'ť': '.#.#/###./.#../.#../..#.',
  '◆': '..#../.###./#####/.###./..#..', '¤': '.##./####/####/####/.##.',   // bärnsten och mynt (rapport 2: ritades som «a»)
  '★': '..#../#####/.###./.#.#.', '♥': '/#.#/###/.#.', '→': '/..#./####/..#.', '✓': '/...#/#.#./.#..',
};
const GB = {
  A: '.####./##..##/##..##/######/##..##/##..##/##..##', B: '#####./##..##/##..##/#####./##..##/##..##/#####.',
  C: '.####./##..##/##..../##..../##..../##..##/.####.', D: '#####./##..##/##..##/##..##/##..##/##..##/#####.',
  E: '#####/##.../##.../####./##.../##.../#####', F: '#####/##.../##.../####./##.../##.../##...',
  G: '.####./##..##/##..../##.###/##..##/##..##/.####.', H: '##..##/##..##/##..##/######/##..##/##..##/##..##',
  I: '##/##/##/##/##/##/##', J: '...##/...##/...##/...##/...##/##.##/.###.',
  K: '##..##/##.##./####../###.../####../##.##./##..##', L: '##.../##.../##.../##.../##.../##.../#####',
  M: '##...##/###.###/#######/##.#.##/##...##/##...##/##...##', N: '##..##/###.##/###.##/######/##.###/##.###/##..##',
  O: '.####./##..##/##..##/##..##/##..##/##..##/.####.', P: '#####./##..##/##..##/#####./##..../##..../##....',
  Q: '.####./##..##/##..##/##..##/##.###/##.##./.###.#', R: '#####./##..##/##..##/#####./####../##.##./##..##',
  S: '.####./##..##/###.../.####./...###/##..##/.####.', T: '######/..##../..##../..##../..##../..##../..##..',
  U: '##..##/##..##/##..##/##..##/##..##/##..##/.####.', V: '##..##/##..##/##..##/##..##/.####./.####./..##..',
  W: '##...##/##...##/##...##/##.#.##/#######/###.###/##...##', X: '##..##/##..##/.####./..##../.####./##..##/##..##',
  Y: '##..##/##..##/.####./..##../..##../..##../..##..', Z: '######/....##/...##./..##../.##.../##..../######',
  a: '//.###./...##/.####/##.##/.####', b: '##.../##.../####./##.##/##.##/##.##/####.', c: '//.###/##../##../##../.###',
  d: '...##/...##/.####/##.##/##.##/##.##/.####', e: '//.###./##.##/#####/##.../.####', f: '.###/##../####/##../##../##../##..',
  g: '//.####/##.##/##.##/##.##/.####/...##/.###.', h: '##.../##.../####./##.##/##.##/##.##/##.##', i: '##//##/##/##/##/##',
  j: '.##//.##/.##/.##/.##/.##/.##/##.', k: '##.../##.../##.##/####./###../####./##.##', l: '##./##./##./##./##./##./.##',
  m: '//######./##.#.##/##.#.##/##.#.##/##.#.##', n: '//####./##.##/##.##/##.##/##.##', o: '//.###./##.##/##.##/##.##/.###.',
  p: '//####./##.##/##.##/##.##/####./##.../##...', q: '//.####/##.##/##.##/##.##/.####/...##/...##', r: '//##.#/####/##../##../##..',
  s: '//.####/##.../.###./...##/####.', t: '.##./.##./####/.##./.##./.##./..##', u: '//##.##/##.##/##.##/##.##/.####',
  v: '//##.##/##.##/##.##/.###./..#..', w: '//##...##/##.#.##/##.#.##/#######/.##.##.', x: '//##.##/##.##/.###./##.##/##.##',
  y: '//##.##/##.##/##.##/##.##/.####/...##/.###.', z: '//#####/...##/.###./##.../#####',
  0: '.###./##.##/##.##/##.##/##.##/##.##/.###.', 1: '.##./###./.##./.##./.##./.##./####', 2: '.###./##.##/...##/..##./.##../##.../#####',
  3: '####./...##/...##/.###./...##/...##/####.', 4: '...##/..###/.####/##.##/#####/...##/...##', 5: '#####/##.../####./...##/...##/##.##/.###.',
  6: '.###./##.../##.../####./##.##/##.##/.###.', 7: '#####/...##/...##/..##./..##./.##../.##..', 8: '.###./##.##/##.##/.###./##.##/##.##/.###.',
  9: '.###./##.##/##.##/.####/...##/...##/.###.',
  '.': '/////##/##', ',': '/////.##/.##/##.', '!': '##/##/##/##//##/##', '?': '.###./##.##/...##/..##./.##..//.##..',
  ':': '//##/##//##/##', ';': '//.##/.##//.##/.##/##.', "'": '##/##', '"': '##.##/##.##', '’': '.##/.##/##.', '‘': '.##/##./##.',
  '”': '.##.##/.##.##/##.##.', '“': '.##.##/##.##./##.##.', '„': '/////.##.##/.##.##/##.##.', '‚': '/////.##/.##/##.',
  '-': '///####/####', '–': '///#####/#####', '—': '///#######/#######', '(': '.##/##./##./##./##./##./.##',
  '/': '...##/...##/..##./..##./.##../##.../##...', '\\': '##.../##.../.##../.##../..##./...##/...##',
  '+': '//..##../######/######/..##..', '=': '/#####/#####//#####/#####', '%': '##..##/##.##./...##./..##../.##.../.##.##/##..##',
  '&': '.###../##.##./##.##./.###../##.###/##.##./.###.#', '#': '.##.##./#######/.##.##./.##.##./#######/.##.##.',
  '*': '#.#.#/.###./#.#.#', '«': '/..##.##/.##.##./##.##../.##.##./..##.##', '…': '/////##.##.##/##.##.##',
  '<': '/...##/..##./.##../..##./...##', '_': '///////######', '×': '//##.##/.###./##.##', '·': '///##/##', '•': '//.##./####/####/.##.',
  '°': '.##./#..#/#..#/.##.', '[': '###/##./##./##./##./##./###', '@': '.#####./##...##/##.####/##.#.##/##.####/##...../.#####.', '|': '##/##/##/##/##/##/##',
  '€': '..####/.##.../#####./.##.../#####./.##.../..####', '$': '..##../.#####/##.#../.####./..#.##/#####./..##..',
  '£': '..###./.##.##/.##.../####../.##.../.##.../######', '¿': '//..##.//..##./.##../##.../##.##/.###.', '¡': '//##//##/##/##/##/##', '~': '///.##.#/#.##.',
  'ı': '//##/##/##/##/##', 'ß': '.###./##.##/##.##/##.#./##.##/##.##/##.#.', 'æ': '//.###.###./...###.##/.########/##.###.../.###.####',
  'Æ': '.######/##.##../##.##../######./##.##../##.##../##.####', 'œ': '//.###.###./##.###.##/##.######/##.###.../.###.####',
  'Œ': '.######/##.##../##.##../##.###./##.##../##.##../.######', 'ø': '//.#####/##.###/###.##/##..##/#####.',
  'Ø': '.#####/##..##/##.###/##.###/###.##/###.##/#####.', 'ł': '.##./.##./.###/###./.##./.##./..##', 'Ł': '.##../.##../.###./###../.##../.##../.####',
  'ď': '...##.#/...##.#/.####../##.##../##.##../##.##../.####..', 'ť': '.##.#/.##.#/####./.##../.##../.##../..##.',
  '◆': '...#.../..###../.#####./#######/.#####./..###../...#...', '¤': '..###../.#####./#######/#######/#######/.#####./..###..',
  '★': '...#.../...#.../#######/.#####./..###../.##.##./.#...#.', '♥': '/.##.##./#######/#######/.#####./..###../...#...',
  '→': '//...##./#######/#######/...##..', '✓': '/.....##/....##./##.##../.###.../..#....',
};
for (const G of [GS, GB]) { G[')'] = mir(G['(']); G[']'] = mir(G['[']); G['>'] = mir(G['<']); G['»'] = mir(G['«']); }

const MARKS = {
  small: {
    acute: () => ['.#', '#.'], grave: () => ['#.', '.#'], circ: () => ['.#.', '#.#'], caron: () => ['#.#', '.#.'],
    uml: (w) => [w % 2 === 0 && w >= 4 ? '#..#' : '#.#'], tilde: () => ['.#.#', '#.#.'], ring: () => ['##', '##'], dot: () => ['#'],
    breve: () => ['#..#', '.##.'], ogonek: () => ['#.', '.#'], cedilla: () => ['.#', '#.'],
  },
  big: {
    acute: () => ['.##', '##.'], grave: () => ['##.', '.##'], circ: () => ['.##.', '#..#'], caron: () => ['#..#', '.##.'],
    uml: (w) => (w % 2 === 0 ? ['##..##', '##..##'].map((r) => (w < 6 ? '#..#' : r)) : ['##.##', '##.##']), tilde: () => ['.##.#', '#.##.'],
    ring: () => ['.##.', '#..#', '.##.'], dot: () => ['##', '##'], breve: () => ['#...#', '.###.'], ogonek: () => ['##.', '.##'], cedilla: () => ['.##', '##.'],
  },
};
const COMB = { acute: '́', grave: '̀', circ: '̂', uml: '̈', tilde: '̃', caron: '̌', ring: '̊', dot: '̇', breve: '̆', ogonek: '̨', cedilla: '̧' };
const SET = {
  acute: 'aeiouyncszAEIOUYNCSZ', grave: 'aeiouAEIOU', circ: 'aeiouAEIOU', uml: 'aeiouyAEIOUY', tilde: 'aonAON',
  caron: 'cenrszCDENRSTZ', ring: 'auAU', dot: 'zZI', breve: 'gG', ogonek: 'aeAE', cedilla: 'csCS',
};

function buildFont(G, o) {
  const { top, cap, desc, kind } = o, AH = top + cap + desc, glyphs = {};
  const bitmap = (def) => { const r = def.split('/'), w = Math.max(1, ...r.map((x) => x.length)); const rows = [];
    for (let i = 0; i < AH; i++) rows.push((i >= top && r[i - top] ? r[i - top] : '').padEnd(w, '.').split('')); return { w, rows }; };
  for (const [ch, def] of Object.entries(G)) glyphs[ch] = bitmap(def);
  const M = MARKS[kind];
  for (const [mark, bases] of Object.entries(SET)) for (const b of bases) {
    const ch = (b + COMB[mark]).normalize('NFC');
    if (ch.length !== 1 || glyphs[ch]) continue;
    const base = glyphs[b === 'i' ? 'ı' : b], upper = b !== b.toLowerCase();
    const m = M[mark](base.w), mw = m[0].length, W = Math.max(base.w, mw), bx = (W - base.w) >> 1;
    const rows = base.rows.map((r) => { const n = Array(W).fill('.'); r.forEach((c, i) => { n[bx + i] = c; }); return n; });
    let mx = (W - mw) >> 1, y0;
    if (mark === 'ogonek') { mx = W - mw; y0 = top + cap; }
    else if (mark === 'cedilla') y0 = top + cap;
    else if (kind === 'small') y0 = (upper && m.length === 1 ? 0 : top - m.length);
    else y0 = upper ? Math.max(0, 2 - m.length) + (m.length === 3 ? 0 : 0) : top + 1 - m.length;
    m.forEach((r, j) => { for (let i = 0; i < mw; i++) if (r[i] === '#' && rows[y0 + j]) rows[y0 + j][mx + i] = '#'; });
    glyphs[ch] = { w: W, rows };
  }
  // okänt tecken: liten ruta
  { const w = kind === 'small' ? 3 : 5, rows = []; for (let i = 0; i < AH; i++) rows.push(Array(w).fill('.'));
    for (let y = top + 1; y < top + cap; y++) for (let x = 0; x < w; x++) if (y === top + 1 || y === top + cap - 1 || x === 0 || x === w - 1) rows[y][x] = '#';
    glyphs['�'] = { w, rows }; }
  let x = 0; for (const g of Object.values(glyphs)) { g.x = x; x += g.w + 1; }
  return { glyphs, top, capH: cap, desc, atlasH: AH, atlasW: x, space: o.space, gap: 1, lineH: o.lineH, atlases: new Map() };
}
export const FONT = {
  small: buildFont(GS, { kind: 'small', top: 2, cap: 5, desc: 2, space: 3, lineH: 10 }),
  big: buildFont(GB, { kind: 'big', top: 3, cap: 7, desc: 2, space: 4, lineH: 13 }),
};
const col = (c, d) => (c == null ? d : typeof c === 'number' ? css(c) : c);
function atlas(F, color) {
  let a = F.atlases.get(color);
  if (a) return a;
  a = document.createElement('canvas'); a.width = F.atlasW; a.height = F.atlasH;
  const g = a.getContext('2d'); g.fillStyle = color;
  for (const gl of Object.values(F.glyphs)) gl.rows.forEach((r, y) => { for (let x = 0; x < gl.w; x++) if (r[x] === '#') g.fillRect(gl.x + x, y, 1, 1); });
  F.atlases.set(color, a);
  return a;
}
export function hasGlyph(ch, big) { return ch === ' ' || !!(big ? FONT.big : FONT.small).glyphs[ch]; }
export function textW(s, big) {
  const F = big ? FONT.big : FONT.small; let w = 0;
  for (const ch of String(s)) w += ch === ' ' || ch === ' ' ? F.space : (F.glyphs[ch] || F.glyphs['�']).w + F.gap;
  return Math.max(0, w - F.gap);
}
function rawText(g, F, s, x, y, color) {
  const a = atlas(F, color);
  for (const ch of s) {
    if (ch === ' ' || ch === ' ') { x += F.space; continue; }
    const gl = F.glyphs[ch] || F.glyphs['�'];
    g.drawImage(a, gl.x, 0, gl.w, F.atlasH, x, y, gl.w, F.atlasH);
    x += gl.w + F.gap;
  }
}
const TEXTS = new Map();
// y = versalhöjdens överkant. color/shadow: css-sträng eller 0xRRGGBB (shadow: true ger mörkbrun). align: 'l' | 'c' | 'r'.
export function drawText(ctx, s, x, y, { color, big = false, shadow = null, align = 'l' } = {}) {
  s = String(s ?? ''); if (!s) return 0;
  const F = big ? FONT.big : FONT.small, c1 = col(color, '#56321e'), c2 = shadow ? col(shadow === true ? null : shadow, '#3a2012') : '';
  const key = (big ? 'B' : 's') + c1 + '|' + c2 + '|' + s;
  let c = TEXTS.get(key);
  if (!c) {
    if (TEXTS.size > 1500) TEXTS.clear();
    c = document.createElement('canvas'); c.width = Math.max(1, textW(s, big)); c.height = F.atlasH + 1;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    if (c2) rawText(g, F, s, 0, 1, c2);
    rawText(g, F, s, 0, 0, c1);
    TEXTS.set(key, c);
  }
  x = Math.round(align === 'c' ? x - c.width / 2 : align === 'r' ? x - c.width : x);
  ctx.drawImage(c, x, Math.round(y) - F.top);
  return c.width;
}
// radbrytning: → rader som ryms inom maxW bildpunkter
export function wrapText(s, maxW, big) {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (!line || textW(test, big) <= maxW) line = test; else { out.push(line); line = word; }
    }
    out.push(line);
  }
  return out;
}

// =====================================================================================================
// LOGGAN «DINO ZOO TYCOON» 180×56
// =====================================================================================================
function bokstav(ch) { // → { w, m } mask 20 hög
  const W = ch === 'I' ? 6 : 16, H = 20, m = new Uint8Array(W * H);
  const rr = (x, y, w, h, r, v = 1) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < W && j < H && inRR(i, j, x, y, w, h, r)) m[j * W + i] = v; };
  const O = () => { rr(0, 0, 16, 20, 6); rr(5, 5, 6, 10, 3, 0); };
  if (ch === 'O') O();
  if (ch === 'C') { O(); rr(11, 7, 5, 6, 0, 0); rr(10, 6, 3, 8, 0, 0); }
  if (ch === 'D') { rr(0, 0, 16, 20, 6); rr(0, 0, 9, 20, 2); rr(5, 5, 6, 10, 3, 0); rr(5, 5, 3, 10, 1, 0); }
  if (ch === 'I') rr(0, 0, 6, 20, 2);
  if (ch === 'T') { rr(0, 0, 16, 6, 2); rr(5, 0, 6, 20, 2); }
  if (ch === 'N') { rr(0, 0, 5, 20, 2); rr(11, 0, 5, 20, 2); for (let y = 0; y < 20; y++) { const x = Math.round(y * 10 / 19); rr(x, y, 6, 1, 0); } m[0] = 0; m[W * H - 1] = 0; }
  if (ch === 'Z') { rr(0, 0, 16, 6, 2); rr(0, 14, 16, 6, 2); for (let y = 5; y < 15; y++) { const x = Math.round(10 - (y - 4) * 10 / 11); rr(x, y, 6, 1, 0); } }
  if (ch === 'Y') { rr(5, 9, 6, 11, 2); for (let y = 0; y < 11; y++) { const x = Math.round(y * 5 / 10); rr(x, y, 6, 1, 0); rr(10 - x, y, 6, 1, 0); } m[0] = 0; m[15] = 0; }
  return { w: W, h: H, m };
}
function logorad(text, farg) { // → Pix med fyllda bokstäver, kontur och skugga nedåt
  const bs = [...text].map((ch) => (ch === ' ' ? null : bokstav(ch)));
  let w = 0; for (const b of bs) w += b ? b.w + 2 : 8; w -= 2;
  const P = Pix(w + 2, 20 + 5), M = new Uint8Array(P.w * P.h);
  let x = 1;
  for (const b of bs) { if (!b) { x += 8; continue; }
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) if (b.m[j * b.w + i]) {
      const up = j === 0 || !b.m[(j - 1) * b.w + i], dn = j === b.h - 1 || !b.m[(j + 1) * b.w + i], le = i === 0 || !b.m[j * b.w + i - 1];
      const c = up ? farg[0] : dn ? farg[4] : le && j < 13 ? farg[0] : j < 7 ? farg[1] : j < 14 ? farg[2] : farg[3];
      P.px(x + i, 1 + j, c); M[(1 + j) * P.w + x + i] = 1;
    }
    x += b.w + 2; }
  const O = new Uint8Array(P.w * P.h);
  for (let y = 0; y < P.h; y++) for (let xx = 0; xx < P.w; xx++) { if (M[y * P.w + xx]) { O[y * P.w + xx] = 1; continue; }
    out: for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = xx + dx, b = y + dy; if (a >= 0 && b >= 0 && a < P.w && b < P.h && M[b * P.w + a]) { O[y * P.w + xx] = 1; P.px(xx, y, MORK); break out; } } }
  for (let y = P.h - 1; y >= 0; y--) for (let xx = 0; xx < P.w; xx++) if (!O[y * P.w + xx] && ((y > 0 && O[(y - 1) * P.w + xx]) || (y > 1 && O[(y - 2) * P.w + xx]))) P.px(xx, y, 0x2e1a10);
  return P;
}
function blad(P, x0, y0, x1, y1, bred) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) { const t = i / n, cx = Math.round(x0 + (x1 - x0) * t), cy = Math.round(y0 + (y1 - y0) * t), hw = Math.round(bred * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.8);
    for (let k = -hw; k <= hw; k++) P.px(cx, cy + k, k === 0 ? GRAS[3] : k < 0 ? (k === -hw ? GRAS[0] : GRAS[1]) : GRAS[2]); }
}
export function logo() {
  return cached('ui:logo', () => {
    const P = Pix(180, 56);
    // djungelblad bakom andra raden
    const B = Pix(180, 56);
    blad(B, 58, 50, 22, 36, 4); blad(B, 60, 46, 34, 27, 3); blad(B, 56, 52, 30, 52, 3); blad(B, 168, 50, 177, 36, 3);
    B.kontur(); stamp(P, B, 0, 0);
    // dinosaurien som kikar fram bakom «ON»
    const D = Pix(180, 56), g = GRAS;
    D.rect(151, 18, 15, 34, g[1]); D.rect(151, 22, 4, 30, g[0]); D.rect(163, 20, 3, 32, g[2]);
    D.ellips(155, 14, 12, 9, g[1]); D.ellips(144, 18, 9, 6, g[1]);
    D.ellips(153, 8, 7, 2, g[0]); D.ellips(142, 15, 5, 1, g[0]);
    D.ellips(147, 22, 7, 1, g[2]); D.rect(160, 16, 6, 6, g[2]);
    for (const [sx, sy] of [[157, 4], [162, 6], [166, 10]]) { D.px(sx, sy, g[3]); D.px(sx + 1, sy, g[3]); D.px(sx + 1, sy - 1, g[3]); D.px(sx + 2, sy + 1, g[3]); }
    D.ellips(150, 12, 3, 3, VIT); D.rect(148, 11, 2, 4, 0x3a2012); D.px(148, 11, 0xffffff);
    D.px(137, 16, g[4]); D.px(137, 17, g[4]);
    D.linje(136, 21, 146, 22, g[4]); D.px(147, 21, g[4]); D.px(148, 20, g[4]);
    D.rect(152, 18, 2, 2, mix(g[1], 0xf07898, 0.55));
    D.kontur(); stamp(P, D, 0, 0);
    const r1 = logorad('DINO ZOO', [0xfffbe0, 0xfff0a0, 0xf6d050, 0xf0a838, 0xc87820]);
    const r2 = logorad('TYCOON', [0xe0f490, 0xa8d65a, 0x86c04a, 0x67a63e, 0x3f7a32]);
    stamp(P, r1, 6, 2); stamp(P, r2, 60, 29);
    // tassarna som håller i bokstäverna
    const T = Pix(180, 56);
    for (const tx of [146, 160]) { T.rect(tx, 27, 6, 4, g[1]); T.rect(tx, 27, 6, 1, g[0]); T.px(tx, 31, VIT); T.px(tx + 2, 31, VIT); T.px(tx + 4, 31, VIT); T.rect(tx + 5, 28, 1, 3, g[2]); }
    T.kontur(); stamp(P, T, 0, 0);
    return P.canvas();
  });
}

// =====================================================================================================
// APPIKONEN 1024×1024: ritad i 64×64 och förstorad ×16. Helt täckande (ingen genomskinlighet).
// =====================================================================================================
export function appIconSmall() {
  return cached('ui:appicon64', () => {
    const P = Pix(64, 64), g = GRAS;
    // varm bakgrund med solstrålar
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const dx = x - 31.5, dy = y - 34.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + Math.PI;
      const str = Math.floor(a / (Math.PI / 8) + 0.5) % 2 === 0;
      P.px(x, y, r < 22 ? 0xffe9a0 : r > 44 ? (str ? 0xf09a3c : 0xe8862e) : str ? 0xfcc85c : 0xf6ae44);
    }
    P.rect(0, 55, 64, 9, 0xd87a2e); P.rect(0, 55, 64, 1, 0xf0a04a);
    for (const [x, y] of [[5, 58], [14, 61], [50, 59], [58, 61], [27, 62], [41, 61]]) P.rect(x, y, 2, 1, 0xb8601e);
    P.skugga(32, 57, 20, 3, 0.3);
    const S = Pix(64, 64);
    // ungen
    S.rect(23, 34, 18, 12, g[1]); S.rect(23, 34, 3, 12, g[0]); S.rect(38, 34, 3, 12, g[2]);
    S.ellips(32, 25, 14, 12, g[1]);
    S.ellips(27, 16, 6, 2, g[0]); for (let y = 16; y < 30; y++) S.px(19 + (y > 24 ? 0 : y < 19 ? 2 : 1), y, g[0]);
    for (let y = 20; y < 36; y++) for (let x = 40; x < 47; x++) if (S.get(x, y) === g[1] && S.get(x + 2, y) < 0) S.px(x, y, g[2]);
    for (let x = 22; x < 43; x++) for (let y = 33; y < 38; y++) if (S.get(x, y) === g[1] && S.get(x, y + 2) < 0) S.px(x, y, g[2]);
    S.ellips(32, 31, 8, 4, 0xd8f08a);                                                            // nos, ljusare
    for (const ex of [25, 39]) { S.ellips(ex, 23, 3, 4, VIT); S.rect(ex - 1, 22, 3, 5, 0x3a2012); S.px(ex - 1, 22, 0xffffff); S.px(ex, 22, 0xffffff); S.px(ex - 1, 23, 0xffffff); }
    S.rect(20, 28, 3, 2, 0xf8a0a8); S.rect(42, 28, 3, 2, 0xf8a0a8);
    S.px(30, 29, g[3]); S.px(34, 29, g[3]);
    S.rect(27, 32, 11, 1, 0x7a2a2a); S.rect(28, 33, 9, 2, 0x7a2a2a); S.rect(30, 34, 5, 1, 0xf07888); S.px(26, 31, 0x7a2a2a); S.px(38, 31, 0x7a2a2a);
    S.px(29, 33, VIT); S.px(35, 33, VIT);
    for (const [sx, sy] of [[24, 12], [31, 10], [38, 12]]) { S.rect(sx, sy, 3, 2, g[3]); S.px(sx + 1, sy - 1, g[3]); }
    // skalhatten
    for (let y = 2; y < 12; y++) for (let x = 20; x < 46; x++) { const dx = (x - 32.5) / 11, dy = (y - 10.5) / 8.5;
      if (dx * dx + dy * dy <= 1 && y <= 9 + [0, 1, 2, 1][(x + 1) % 4]) S.px(x, y, dx + dy * 0.6 > 0.45 ? PAL.vitt[2] : dx + dy < -0.9 ? 0xffffff : dx > 0.15 ? PAL.vitt[1] : VIT); }
    S.rect(27, 5, 3, 2, g[1]); S.rect(36, 6, 2, 2, g[1]);
    // ägget (nedre halvan med sprucken kant)
    for (let y = 34; y < 60; y++) for (let x = 12; x < 53; x++) { const dx = (x - 32) / 18.5, dy = (y - 41.5) / 16.5;
      const zig = 39 + [0, 1, 2, 3, 2, 1][(x + 2) % 6];
      if (dx * dx + dy * dy <= 1 && y >= zig) S.px(x, y, y === zig ? 0xffffff : dx * 0.9 + dy * 0.8 > 0.75 ? PAL.vitt[2] : dx * 0.9 + dy * 0.5 > 0.3 ? PAL.vitt[1] : dx < -0.6 && dy < 0.5 ? 0xffffff : VIT); }
    for (const [x, y, w, h] of [[19, 46, 4, 3], [28, 51, 3, 2], [40, 47, 3, 3], [34, 44, 2, 2], [25, 53, 2, 2], [39, 53, 3, 2]]) { S.rect(x, y, w, h, g[1]); S.px(x, y, g[0]); S.px(x + w - 1, y + h - 1, g[2]); }
    // tassar över skalkanten
    for (const tx of [17, 43]) { S.rect(tx, 37, 5, 4, g[1]); S.rect(tx, 37, 5, 1, g[0]); S.px(tx, 41, VIT); S.px(tx + 2, 41, VIT); S.px(tx + 4, 41, VIT); }
    S.kontur(); stamp(P, S, 0, 0);
    // glitter
    for (const [x, y] of [[8, 12], [55, 18], [53, 6], [9, 40]]) { P.rect(x - 2, y, 5, 1, 0xfffbe0); P.rect(x, y - 2, 1, 5, 0xfffbe0); P.px(x, y, 0xffffff); }
    return P.canvas();
  });
}
export function appIcon() {
  return cached('ui:appicon', () => {
    const s = appIconSmall(), c = document.createElement('canvas'); c.width = c.height = 1024;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#f6ae44'; g.fillRect(0, 0, 1024, 1024);
    g.drawImage(s, 0, 0, 64, 64, 0, 0, 1024, 1024);
    return c;
  });
}
