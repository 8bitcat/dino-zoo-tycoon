// Dino Zoo Tycoon – menygrafiken: 9-delade paneler och knappar, ikoner, pratbubblor, eget pixeltypsnitt, logga och appikon.
// Allt ritas i kod med kit.js (Drömgården-stilen). 1 bildpunkt här = 1 spelpixel; motorn förstorar med heltal.
// Formspråk: pergament med fossilspiraler i hörnen, mörkt trä med bennitar, gröna bladknappar.
import { Pix, PAL, css, mul, mix, hash, cached } from './kit.js';
import { IKON, BUBBLA, ritaLogga, ritaIkon } from './ikoner.js';
import { Form } from './form.js';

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
  if (!down) { P.rect(4, y0 + 1, W - 8, 1, mix(hi, 0xffffff, 0.35)); P.rect(2, y0 + fh - 3, W - 4, 1, mix(ramp[1], ramp[2], 0.5)); P.px(3, y0 + 2, mix(hi, 0xffffff, 0.6)); }
  if (blad) { // bladnerver i hörnen: huvudknappen är ett djungelblad
    P.px(W - 4, y0 + fh - 4, lo); P.px(W - 5, y0 + fh - 4, lo); P.px(W - 4, y0 + fh - 5, lo); P.px(W - 6, y0 + fh - 6, lo);
    P.px(W - 4, y0 + 3, lo); P.px(W - 5, y0 + 4, lo);
    P.px(3, y0 + fh - 4, down ? lo : hi); P.px(4, y0 + fh - 5, down ? lo : hi);
  }
  return { img: P.canvas(), slice: 6, lip: LIP };
}
const PANELS = {
  // pergament i en snidad träram, benvita klor i hörnen
  panel() {
    const W = 26, P = Pix(W, W), T = TRA;
    plate(P, 0, 0, W, W, 3, { k: 0x3a2012, f: T[2], hi: T[0], lo: T[3] });
    plate(P, 2, 2, W - 4, W - 4, 2, { k: T[4], f: PP[0], hi: PP[2], lo: 0xfffcf0 });
    P.rect(4, 4, W - 8, 1, mix(PP[1], PP[0], 0.4)); P.rect(4, 4, 1, W - 8, mix(PP[1], PP[0], 0.4));
    horn(W, W, 1, (x, y, sx, sy) => {
      for (const [a, b, c] of [[1, 0, 0], [2, 0, 0], [3, 0, 1], [4, 0, 1], [5, 0, 2], [0, 1, 0], [0, 2, 0], [0, 3, 1], [0, 4, 1], [0, 5, 2], [1, 1, 0], [2, 1, 1], [1, 2, 1], [3, 1, 2], [1, 3, 2], [2, 2, 2]]) P.px(x + sx * a, y + sy * b, PAL.vitt[c]);
      P.px(x + sx * 6, y, T[4]); P.px(x, y + sy * 6, T[4]); P.px(x + sx * 4, y + sy, T[4]); P.px(x + sx, y + sy * 4, T[4]); P.px(x + sx * 3, y + sy * 2, T[4]); P.px(x + sx * 2, y + sy * 3, T[4]);
      ammonit(P, x + sx * 4, y + sy * 4, sx, sy, PP[2], PP[2]);
    });
    return { img: P.canvas(), slice: 10 };
  },
  // mörkt trä: planka med ljus fas, mörk fåra och benvita hörnbeslag
  panel_dark() {
    const W = 22, P = Pix(W, W), D = mix(TRA[3], TRA[4], 0.45);
    plate(P, 0, 0, W, W, 3, { k: 0x2e1a10, f: TRA[3], hi: TRA[1], hi2: TRA[2], lo: TRA[4] });
    plate(P, 3, 3, W - 6, W - 6, 2, { k: TRA[4], f: D, hi: mul(D, 0.88), lo: D });
    horn(W, W, 1, (x, y, sx, sy) => { for (const [a, b, c] of [[1, 1, 0], [2, 1, 0], [1, 2, 0], [3, 1, 1], [1, 3, 1], [2, 2, 2]]) P.px(x + sx * a, y + sy * b, PAL.vitt[c]); P.px(x + sx * 4, y + sy, TRA[4]); P.px(x + sx, y + sy * 4, TRA[4]); });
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
// IKONER 16×16: ritas i ikoner.js
// =====================================================================================================
export const ICON_NAMES = Object.keys(IKON);
export function icon(name) {
  return cached('ui:icon:' + name, () => {
    const P = Pix(16, 16), F = Form(16, 16);
    if (!IKON[name]) console.warn('ui.icon: okänt namn', name);
    (IKON[name] || IKON.close)(F);
    F.bake({ into: P }); P.kontur();
    return P.canvas();
  });
}

// =====================================================================================================
// PRATBUBBLOR 11×11
// =====================================================================================================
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
// LOGGAN 180×56 och APPIKONEN 64×64 → 1024 (helt täckande): ritas i ikoner.js
// =====================================================================================================
export const logo = () => cached('ui:logo', () => ritaLogga().canvas());
export const appIconSmall = () => cached('ui:appicon64', () => ritaIkon().canvas());
export function appIcon() {
  return cached('ui:appicon', () => {
    const s = appIconSmall(), c = document.createElement('canvas'); c.width = c.height = 1024;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#f4a444'; g.fillRect(0, 0, 1024, 1024);
    g.drawImage(s, 0, 0, 64, 64, 0, 0, 1024, 1024);
    return c;
  });
}
