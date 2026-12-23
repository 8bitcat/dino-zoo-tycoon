// mark.js – marken och staketen i Dino Zoo Tycoon (omritade 23 dec 2026, Drömgården-stilen).
// Marken målas som en stor sammanhängande yta (128×128, som går ihop med sig själv i alla kanter) och klipps sedan i
// rutor om 16. Därför syns inga upprepade rutor, och tuvor, stenar och trädkronor går obrutna över rutgränserna.
import { Pix, PAL, mul, mix, hash, rng, cached } from './kit.js';
import { Form, ramp } from './form.js';

const GR = PAL.gras, JO = PAL.jord, VA = PAL.vatten, VI = PAL.vitt, GU = PAL.gul, RO = PAL.rod, SD = PAL.sand, LI = PAL.lila;
const N = 128, W = (v) => v & 127, R = Math.round;
const ST = [0xd2c8b8, 0xb0a696, 0x8c8278, 0x68605a, 0x48403e];

// mjukt brus som går ihop runt kanterna. c = rutornas storlek
function brus(c, s) {
  const n = N / c, v = (i, j) => hash(((i % n) + n) % n, ((j % n) + n) % n, s), sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => { const i = Math.floor(x / c), j = Math.floor(y / c), u = sm(x / c - i), w = sm(y / c - j); return (v(i, j) * (1 - u) + v(i + 1, j) * u) * (1 - w) + (v(i, j + 1) * (1 - u) + v(i + 1, j + 1) * u) * w; };
}
function yta(s) {
  const a = new Int32Array(N * N), r = rng(s);
  const Y = { a, r, set: (x, y, c) => { a[(W(R(y)) << 7) | W(R(x))] = c; }, get: (x, y) => a[(W(R(y)) << 7) | W(R(x))],
    fyll: (f) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) a[(y << 7) | x] = f(x, y); },
    // n saker utspridda med minst d bildpunkters avstånd
    sprid(n, d, fn) {
      const P = [];
      for (let k = 0; k < n * 30 && P.length < n; k++) {
        const x = (r() * N) | 0, y = (r() * N) | 0;
        if (P.every(([a, b]) => { let dx = Math.abs(a - x), dy = Math.abs(b - y); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); return dx * dx + dy * dy >= d * d; })) P.push([x, y]);
      }
      P.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => fn(x, y, i));
    },
    rader(x, y, rows, pal) { rows.forEach((q, j) => { for (let i = 0; i < q.length; i++) { const c = pal[q[i]]; if (c != null) Y.set(x + i, y + j, c); } }); } };
  return Y;
}

const G0 = GR[1], GLJ = mix(G0, GR[0], 0.42), GMO = mix(G0, GR[2], 0.36), GSK = mix(G0, GR[2], 0.78);
const YTA = {
  grass() {
    const Y = yta(41), n1 = brus(32, 3), n2 = brus(16, 5), T = { l: GLJ, L: GR[0], m: GMO, d: GSK, D: GR[2], k: GR[3] };
    // tre platta gröna toner i stora mjuka fläckar
    Y.fyll((x, y) => { const v = n1(x, y) * 0.64 + n2(x, y) * 0.36; return v > 0.62 ? mix(G0, GR[0], 0.26) : v < 0.37 ? mix(G0, GR[2], 0.24) : G0; });
    Y.sprid(150, 6, (x, y, i) => Y.rader(x, y, [['l.', 'd.'], ['.l', 'd.'], ['ll', '.d'], ['l.l', '.d.']][i % 4], T));
    Y.sprid(46, 13, (x, y, i) => Y.rader(x, y, [['..L..', 'l.L.l', 'lDlDl', '.kDk.'], ['.L..L', '.lDl.', 'DkDk.'], ['L..', 'lL.L', 'Dllk', '.kD.']][i % 3], T));
    Y.sprid(11, 26, (x, y, i) => {   // blommor i små grupper
      const B = [[0xfff8ec, GU[1]], [RO[0], GU[0]], [0xfff8ec, GU[1]], [GU[1], 0xfff8ec], [LI[0], GU[0]]][i % 5];
      for (const [dx, dy] of [[0, 0], [5, 2], [2, 5]].slice(0, 2 + (i % 2))) { Y.set(x + dx, y + dy + 2, GR[3]); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) Y.set(x + dx + a, y + dy + b, a + b > 0 ? mul(B[0], 0.86) : B[0]); Y.set(x + dx, y + dy, B[1]); } });
    Y.sprid(6, 36, (x, y) => Y.rader(x, y, ['.aa.', 'abbc', '.cc.', '.kk.'], { a: ST[0], b: ST[1], c: ST[2], k: GR[2] }));
    return Y.a; },
  path() {
    const Y = yta(51), n = brus(16, 8), B = JO[0], L = mix(B, 0xfff0d0, 0.3), M = mul(B, 0.9), D = mul(B, 0.79);
    Y.fyll((x, y) => { const v = n(x, y); return v > 0.66 ? mix(B, 0xfff0d0, 0.14) : v < 0.3 ? mul(B, 0.95) : B; });
    Y.sprid(120, 7, (x, y, i) => Y.rader(x, y, [['l'], ['m'], ['ll', '.m'], ['mm']][i % 4], { l: L, m: M }));
    Y.sprid(64, 11, (x, y, i) => Y.rader(x, y, [['.ab.', 'abbc', '.dd.'], ['ab', 'cc', 'dd'], ['.aa.', 'abbc', 'bbcc', '.dd.'], ['ab.', 'dd.']][i % 4], { a: mix(L, 0xffffff, 0.35), b: mix(B, ST[0], 0.6), c: mix(B, ST[1], 0.7), d: D }));
    return Y.a; },
  sand() {
    const Y = yta(61), n = brus(32, 12), B = SD[0];
    Y.fyll((x, y) => { const v = n(x, y), k = (y + R(Math.sin(x * Math.PI / 32) * 2.4 + v * 9)) % 9; return v > 0.42 && k === 0 && hash(x >> 2, y >> 3, 4) > 0.24 ? SD[1] : v > 0.42 && k === 1 && hash(x >> 2, (y - 1) >> 3, 4) > 0.24 ? 0xfff2cc : v < 0.26 ? mix(B, SD[1], 0.35) : B; });
    Y.sprid(60, 9, (x, y, i) => Y.rader(x, y, [['l'], ['d'], ['ll'], ['dd']][i % 4], { l: 0xfff4d4, d: SD[1] }));
    Y.sprid(8, 30, (x, y, i) => Y.rader(x, y, i % 2 ? ['.w.', 'wvw', 'vdv', '.k.'] : ['.aa', 'abc', 'kk.'], { w: VI[0], v: 0xffc8b0, d: 0xe89878, k: SD[2], a: ST[0], b: ST[1], c: ST[2] }));
    return Y.a; },
  mud() {
    const Y = yta(71), n = brus(16, 17), n2 = brus(32, 18), B = 0x6c4630, L = 0x83583c, D = 0x543424, POL = mix(B, 0x7c8c90, 0.5);
    Y.fyll((x, y) => { const v = n(x, y) * 0.6 + n2(x, y) * 0.4; return v < 0.3 ? POL : v < 0.335 ? D : v > 0.62 ? L : B; });
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Y.get(x, y) === POL && (x + y * 3) % 11 < 3 && y % 4 === 0) Y.set(x, y, 0xa8bcc0);
    Y.sprid(70, 8, (x, y, i) => Y.rader(x, y, [['ll', 'dd'], ['.ll', 'dd.'], ['dd'], ['l.', 'd.']][i % 4], { l: 0x966848, d: D }));
    return Y.a; },
  rock() {   // klipphällar: en cell per platta, ljus kant uppe till vänster och mörk spricka nere till höger
    const Y = yta(81), P = [], T = [mix(ST[1], ST[0], 0.3), ST[1], mix(ST[1], ST[2], 0.3), mix(ST[1], 0xc8a888, 0.22)]; Y.sprid(74, 11, (x, y) => P.push([x, y]));
    const id = new Int16Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let b = 1e9, k = 0; P.forEach(([a, c], i) => { let dx = Math.abs(a - x), dy = Math.abs(c - y); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy) * 1.3; const d = dx * dx + dy * dy; if (d < b) { b = d; k = i; } }); id[(y << 7) | x] = k; }
    const I = (x, y) => id[(W(y) << 7) | W(x)];
    Y.fyll((x, y) => { const k = I(x, y), t = T[k % 4]; if (I(x + 1, y) !== k || I(x, y + 1) !== k) return hash(x, y, 3) < 0.86 ? ST[2] : ST[3]; if (I(x - 1, y) !== k || I(x, y - 1) !== k) return mix(ST[0], 0xffffff, 0.16); return hash(x >> 1, y, 5) < 0.06 ? ST[2] : t; });
    Y.sprid(16, 22, (x, y, i) => Y.rader(x, y, i % 2 ? ['.g.', 'gGg', '.k.'] : ['gg', 'Gk'], { g: GR[2], G: GR[1], k: GR[3] }));
    return Y.a; },
  water() {
    const Y = yta(91), n = brus(32, 23), D = mix(VA[2], VA[3], 0.42);
    Y.fyll((x, y) => { const v = n(x, y); return v < 0.38 ? mix(VA[2], VA[3], 0.26) : v > 0.7 ? mix(VA[2], VA[1], 0.26) : VA[2]; });
    Y.sprid(74, 10, (x, y, i) => Y.rader(x, y, [['.lll..', 'l...ll', '.d....'], ['.ll.', 'l..l', '.dd.'], ['ll..ll', '..ll..', '..dd..'], ['lll', '.dd']][i % 4], { l: VA[1], d: D }));
    Y.sprid(14, 26, (x, y) => Y.rader(x, y, ['.l.', 'lwl', '.l.'], { l: VA[1], w: 0xf0fcff }));
    return Y.a; },
  // mark som inte är köpt: tät skog uppifrån, kronorna överlappar varandra
  locked() {
    const Y = yta(101), B0 = 0x2f5c2e, B1 = 0x24482a;
    const LOV = [[0x7cb84a, 0x5c9c40, GR[3], GR[4], B0], [0x5ca44c, 0x478c44, 0x37743c, 0x2b6034, B1], [0x94c04c, 0x74a440, 0x558a38, 0x3f7030, B0]];
    Y.fyll((x, y) => (hash(x >> 1, y >> 1, 6) < 0.3 ? B0 : B1));
    Y.sprid(150, 8.6, (x, y, i) => {
      const L = LOV[hash(i, 2, 9) < 0.5 ? 0 : hash(i, 2, 9) < 0.8 ? 1 : 2], gran = i % 5 === 0, r = gran ? 6 : 5.4 + hash(i, 1, 9) * 2.2;
      const q = [[-0.42, 0.25, 0.62], [0.42, 0.28, 0.6], [0, -0.3, 0.68], [0, 0.35, 0.6]].map(([a, b, s]) => [a * r, b * r, s * r]);
      for (let dy = -9; dy <= 10; dy++) for (let dx = -9; dx <= 9; dx++) {
        let t = -1; const d = Math.hypot(dx, dy);
        if (gran) { const v = Math.cos(Math.atan2(dy, dx) * 7); if (d < r * (0.84 + 0.2 * v)) { const s = (dx * 0.55 + dy * 0.7) / r; t = s < -0.42 ? 1 : s < 0.1 ? 2 : 3; if (v < -0.55 && d > 1.6) t = Math.min(4, t + 1); if (d < 1.2) t = 0; } }
        else for (const [a, b, s] of q) { const nx = (dx - a) / s, ny = (dy - b) / s; if (nx * nx + ny * ny <= 1) { const l = nx * 0.55 + ny * 0.72 + dy / r * 0.3; t = l < -0.62 ? 0 : l < -0.2 ? 1 : l < 0.42 ? 2 : 3; } }
        if (t >= 0) Y.set(x + dx, y + dy, L[t]); else if (dy > 0 && Math.hypot(dx - 1.5, dy - 2) < r) Y.set(x + dx, y + dy, B1);
      }
    });
    return Y.a; },
};
const tex = (k) => cached('yta:' + k, YTA[k]);

// ---------- kanterna ----------
// kantens djup längs varje sida (period 16, ändarna = 2 så att kanten löper obruten mellan rutor)
const DEP = [
  [2, 2, 3, 3, 2, 1, 1, 2, 2, 3, 2, 2, 1, 2, 2, 2], [2, 3, 2, 2, 1, 2, 2, 3, 3, 2, 2, 1, 2, 2, 3, 2],
  [2, 2, 1, 2, 2, 3, 3, 2, 2, 1, 2, 2, 3, 2, 2, 2], [2, 2, 2, 3, 2, 1, 2, 2, 3, 3, 2, 1, 1, 2, 2, 2]];
// mask: N1 Ö2 S4 V8 NÖ16 SÖ32 SV64 NV128 (bit satt = grannen har samma mark). t < 0 utanför, t ≥ 0 inne.
function falt(m, x, y, plus, Rr) {
  const tN = m & 1 ? 99 : y + 0.5 - (DEP[0][x & 15] + plus), tE = m & 2 ? 99 : 15.5 - x - (DEP[1][y & 15] + plus),
    tS = m & 4 ? 99 : 15.5 - y - (DEP[2][x & 15] + plus), tW = m & 8 ? 99 : x + 0.5 - (DEP[3][y & 15] + plus);
  const h = (a, b) => (a < Rr && b < Rr ? Rr - Math.hypot(Rr - a, Rr - b) : Math.min(a, b)), r = 2.5 + plus;
  let t = Math.min(h(tN, tW), h(tN, tE), h(tS, tW), h(tS, tE));
  if ((m & 9) === 9 && !(m & 128)) t = Math.min(t, Math.hypot(x + 0.5, y + 0.5) - r);
  if ((m & 3) === 3 && !(m & 16)) t = Math.min(t, Math.hypot(15.5 - x, y + 0.5) - r);
  if ((m & 6) === 6 && !(m & 32)) t = Math.min(t, Math.hypot(15.5 - x, 15.5 - y) - r);
  if ((m & 12) === 12 && !(m & 64)) t = Math.min(t, Math.hypot(x + 0.5, 15.5 - y) - r);
  return t;
}
function rita(kind, X, Y, m) {
  const P = Pix(16, 16), inn = tex(kind), gr = tex('grass'), vatten = kind === 'water', klippa = kind === 'rock', plus = vatten ? 1 : 0, Rr = vatten ? 5 : klippa ? 3 : 4;
  const tf = (x, y) => falt(m, x, y, plus, Rr), kant = { path: [mix(JO[2], JO[3], 0.3), JO[1], mul(JO[0], 0.88)], sand: [SD[2], SD[1], SD[1]], mud: [0x452a1e, 0x583826, 0x5e3c2a], locked: [0x24482a, 0x24482a, 0x2f5c2e] }[kind];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const i = ((Y * 16 + y) << 7) | (X * 16 + x); if (m === 255) { P.px(x, y, inn[i]); continue; }
    const t = tf(x, y), hh = hash(x + X * 16, y + Y * 16, 91), upp = tf(x, y - 1) < t - 0.4, ner = tf(x, y + 1) < t - 0.4; let c = inn[i];
    if (t < 0) {
      c = gr[i];
      if (vatten) { if (t >= -1) c = upp ? SD[2] : mix(SD[1], SD[2], 0.4); else if (t >= -2) c = upp ? SD[1] : SD[0]; else if (t >= -3) c = hh < 0.7 ? GR[2] : GR[3]; }
      else if (t >= -1) c = hh < 0.62 ? GR[3] : GR[2]; else if (t >= -2 && hh < 0.4) c = hh < 0.16 ? GR[0] : GR[2];
    } else if (vatten) c = t < 1 ? (hh < 0.8 ? 0xf0fcff : VA[0]) : t < 2 ? VA[0] : t < 3 ? VA[1] : c;
    else if (klippa) c = t < 1 ? (ner ? ST[4] : mix(ST[0], 0xffffff, 0.34)) : t < 2 && ner ? ST[3] : c;
    else c = t < 1 ? (upp || !ner ? kant[0] : kant[1]) : t < 2 ? (hh < 0.66 ? kant[2] : c) : c;
    P.px(x, y, c);
  }
  return P.canvas();
}
export function groundTile(kind, x = 0, y = 0, nb) {
  if (!YTA[kind]) kind = 'path';
  const X = x & 7, Y = y & 7; let m = 255;
  if (nb && kind !== 'grass') {
    m = (nb.n ? 1 : 0) | (nb.e ? 2 : 0) | (nb.s ? 4 : 0) | (nb.w ? 8 : 0) | (nb.ne ? 16 : 0) | (nb.se ? 32 : 0) | (nb.sw ? 64 : 0) | (nb.nw ? 128 : 0);
    if ((m & 3) !== 3) m |= 16; if ((m & 6) !== 6) m |= 32; if ((m & 12) !== 12) m |= 64; if ((m & 9) !== 9) m |= 128;   // diagonalen spelar bara roll i ett innerhörn
  }
  return cached('g:' + kind + ':' + X + ':' + Y + ':' + m, () => rita(kind, X, Y, m));
}

/* =====================================================  staketen  ===================================================
   16×24, rutan är de nedersta 16 raderna och staketlinjen står på rad 19–20. Rundade stockar med rep, murad sten
   med hällar överst, och stålgaller med varningsgul topp. */
export const TRA = ramp(0xc08850, 6, { mid: 2 }), TRAL = ramp(0xdcaa6c, 6, { mid: 2 }), STEN = ramp(0xaca294, 6, { mid: 2 }), STAL = ramp(0x8698a8, 6, { mid: 2 }), REP = ramp(0xe8d09c, 4), GULT = ramp(0xf4c43c, 5), SVART = ramp(0x4c4048, 4);
export const murverk = (s = 0, h = 4, b = 6) => (x, y) => {
  const j = Math.floor(y / h), o = (j & 1) * (b >> 1) + s, i = Math.floor((x + o) / b); if (y - j * h === h - 1 || x + o - i * b === b - 1) return -0.62;
  return (hash(i, j, 31 + s) - 0.5) * 0.5 + (y - j * h === 0 || x + o - i * b === 0 ? 0.24 : 0); };
export const varn = (x, y) => Math.floor((x + y) / 2) & 1;
const skugglinje = (P, x0, x1, y) => { for (let x = x0; x <= x1; x++) P.px(x, y, 0x1e1a14, 0.24); };
const stolpe = (F, x, y, w, h, M) => { F.part(); F.rect(x, y, w, h, M, { rund: 'x' }); F.rect(x, y, w, 1, M, { l: 0.85, bev: 0 }); };

const FENCE = {
  1(F, n, e, s, w) {
    const rail = (x0, x1) => { for (const y of [10, 15]) { F.part(); F.rect(x0, y, x1 - x0 + 1, 3, TRA, { rund: 'y', f: (x, yy) => (hash(x >> 2, yy, 5) - 0.5) * 0.3 }); } };
    if (n) F.rect(6, 0, 3, 9, TRA, { rund: 'x' }); if (w) rail(0, 7); if (e) rail(8, 15);
    stolpe(F, 5, 6, 5, 14, TRA); F.line(5, 11, 9, 11, REP, 0.4); F.line(5, 12, 9, 12, REP, -0.1); F.add(7, 15, -0.4); F.add(6, 17, -0.4);
    if (s) { F.part(); F.rect(6, 20, 3, 4, TRA, { rund: 'x' }); }
  },
  2(F, n, e, s, w) {
    const topp = (x, y, bw, h) => { F.part(); F.rect(x, y, bw, h, STEN, { l: 0.62, bev: 0.18, f: (a, b) => ((a + (h > 3 ? b : 0)) % 7 === 6 ? -0.35 : 0) }); };
    const rak = (e && w && !n && !s) || (n && s && !e && !w);
    if (n) topp(5, 0, 6, 10);
    const ew = (x0, x1) => { F.part(); F.rect(x0, 11, x1 - x0 + 1, 10, STEN, { bev: 0, f: murverk() }); topp(x0, 8, x1 - x0 + 1, 3); };
    if (rak && e) ew(0, 15); else { if (w) ew(0, 5); if (e) ew(10, 15); if (!(rak && n)) { F.part(); F.rect(4, 9, 8, 12, STEN, { bev: 0.3, f: murverk(1) }); topp(3, 5, 10, 4); } }
    if (s) topp(5, n && rak ? 9 : 18, 6, n && rak ? 15 : 6);
  },
  3(F, n, e, s, w) {
    if (n) F.rect(7, 0, 2, 4, STAL, { rund: 'x' });
    const seg = (x0, x1) => {
      F.part({ line: false }); for (let x = x0; x <= x1; x++) for (let y = 5; y <= 18; y++) if ((x & 3) === 1) F.rect(x, y, 1, 1, STAL, { l: 0.45, bev: 0 }); else if (y === 9 || y === 14) F.rect(x, y, 1, 1, STAL, { l: 0.05, bev: 0 });
      F.part(); F.rect(x0, 18, x1 - x0 + 1, 2, STAL, { rund: 'y' });
      F.part(); for (let x = x0; x <= x1; x++) for (let y = 2; y <= 4; y++) F.rect(x, y, 1, 1, varn(x, y) ? GULT : SVART, { l: 0.62 - (y - 2) * 0.32, bev: 0 }); };
    if (w) seg(0, 6); if (e) seg(9, 15);
    stolpe(F, 5, 1, 5, 19, STAL); F.rect(5, 1, 5, 4, GULT, { rund: 'x' }); F.line(5, 4, 9, 4, GULT, -0.6); F.px(7, 0, RO[1]); F.add(7, 9, -0.7); F.add(7, 15, -0.7);
    if (s) { F.part(); F.rect(7, 20, 2, 4, STAL, { rund: 'x' }); }
  },
};
function grind(F, L, n, e, s, w) {
  const M = [0, TRA, STEN, STAL][L], rand = (x0, x1) => { for (let y = 9; y <= 12; y++) for (let x = x0; x <= x1; x++) F.rect(x, y, 1, 1, varn(x, y) ? GULT : SVART, { l: 0.4, bev: 0 }); };
  if (e || w || !(n || s)) {
    F.part();
    if (L === 1) { F.rect(3, 9, 10, 10, TRAL, { bev: 0.2, f: (x) => (x % 3 === 2 ? -0.55 : 0) }); F.part({ shadow: false }); F.rect(3, 10, 10, 2, TRA); F.rect(3, 16, 10, 2, TRA); F.cap(4, 15.4, 11, 12, 0.6, 0.6, TRA); }
    else if (L === 2) { F.rect(4, 8, 8, 13, TRA, { bev: 0.2, f: (x) => (x % 3 === 2 ? -0.55 : 0) }); for (const y of [10, 17]) F.line(4, y, 11, y, SVART, 0.2); }
    else { F.rect(3, 4, 10, 16, STAL, { l: 0.4, f: (x) => (x === 7 ? -0.8 : x === 8 ? 0.3 : 0) }); rand(3, 12); }
    F.px(10, 14, GU[0]); F.px(10, 15, GU[3]);
    for (const x of [0, 13]) {
      if (L === 2) { const q = x ? 12 : 0; F.part(); F.rect(q, 7, 4, 14, STEN, { bev: 0.25, f: murverk(q, 4, 4) }); F.part(); F.rect(q, 4, 4, 3, STEN, { l: 0.65, bev: 0.2 }); }
      else { stolpe(F, x, L === 1 ? 5 : 1, 3, L === 1 ? 15 : 19, M); if (L === 1) F.line(x, 9, x + 2, 9, REP, 0.3); else { F.rect(x, 1, 3, 3, GULT, { rund: 'x' }); F.px(x + 1, 0, RO[1]); } }
    }
    return;
  }
  // grind i ett staket som går uppifrån och ner: bladet syns från kanten mellan två stolpar
  const t = L === 3 ? 1 : 5, q = L === 2 ? 5 : 7, b = L === 2 ? 6 : 2; if (n) F.rect(q, 0, b, t + 1, M, { rund: 'x' });
  F.part(); F.rect(6, t + 3, 4, 16 - t, L === 3 ? STAL : TRAL, { bev: 0.3, f: (x, y) => ((y - t) % 4 === 0 ? -0.5 : 0) }); if (L === 3) rand(6, 9);
  F.px(9, 13, GU[0]); F.px(9, 14, GU[3]);
  for (const y of [t, 18]) { F.part(); F.rect(5, y, 6, 4, L === 3 ? GULT : M, { bev: 0.4 }); }
  if (s) { F.part(); F.rect(q, 22, b, 2, M, { rund: 'x' }); }
}
export function fenceTile(level, mask, gate = false) {
  level = level === 2 || level === 3 ? level : 1; mask = mask || {};
  const n = !!mask.n, e = !!mask.e, s = !!mask.s, w = !!mask.w, m = (n ? 1 : 0) | (e ? 2 : 0) | (s ? 4 : 0) | (w ? 8 : 0);
  return cached('f:' + level + ':' + m + ':' + (gate ? 1 : 0), () => {
    const F = Form(16, 24); if (gate) grind(F, level, n, e, s, w); else FENCE[level](F, n, e, s, w);
    const P = F.bake(); P.kontur(); const y = level === 2 ? 22 : 21;
    if (gate && (e || w || !(n || s))) skugglinje(P, 0, 15, y); else if (!gate) { if (w) skugglinje(P, 0, 4, y); if (e) skugglinje(P, 11, 15, y); if (!s) skugglinje(P, 5, 10, y); }
    return P.canvas(); });
}
