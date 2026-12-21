// Världen i Dino Zoo Tycoon: mark, staket, byggnader, natur, skräp och människor. Allt ritas i kod i Drömgården-stilen
// (se docs/GRAFIK.md, avsnitt B). 1 bildpunkt = 1 spelpixel, en ruta = 16×16. Ljuset kommer uppifrån vänster.
// Varje funktion cachar sin canvas och ger samma canvas för samma indata.
import { Pix, PAL, mul, mix, hash, rng, cached, flipX } from './kit.js';

export const TILE = 16;

const TR = PAL.tra, ST = PAL.sten, GR = PAL.gras, JO = PAL.jord, VA = PAL.vatten, VI = PAL.vitt, GU = PAL.gul, RO = PAL.rod,
  BL = PAL.bla, LI = PAL.lila, PP = PAL.papper, SF = PAL.skiffer, SD = PAL.sand, TK = PAL.tak;
const DARK = 0x3a2828;          // varm mörk färg för öppningar
const SKUGGA = 0x1e1a14;
const STAL = [0xaebcc6, 0x7f8f9c, 0x566676, 0x3a4656];
const LOV = [0xbfe26a, 0x8fca52, 0x5fa844, 0x3f8438, 0x2c6430];      // lövverk
const BARR = [0x8ed27a, 0x56a860, 0x38864e, 0x286842, 0x1c4c38];     // barr
const KAKT = [0xa8dc7c, 0x6cb85a, 0x4a9450, 0x347044];

// ---------- små hjälpare ----------
function art(P, ox, oy, rows, pal) { rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c != null) P.px(ox + x, oy + y, c); } }); }
// ellips med valfritt centrum (halva bildpunkter går bra). c kan vara en funktion (nx, ny, x, y) → färg
function ell(P, cx, cy, rx, ry, c, al) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x - cx) / rx, ny = (y - cy) / ry; if (nx * nx + ny * ny <= 1) P.px(x, y, typeof c === 'function' ? c(nx, ny, x, y) : c, al);
  }
}
const sh3 = (r) => (nx, ny) => { const s = nx * 0.5 + ny * 0.7; return s < -0.42 ? r[0] : s < 0.3 ? r[1] : r[2]; };
// markskugga som bara läggs där inget är ritat (efter konturen)
function skug(P, cx, cy, rx, ry, al = 0.26) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x - cx) / (rx + 0.3), ny = (y - cy) / (ry + 0.3); if (nx * nx + ny * ny <= 1 && P.get(x, y) < 0) P.px(x, y, SKUGGA, al);
  }
}
// en del med egen kontur som läggs ovanpå (skylt på tak, staty på sockel)
function stamp(P, w, h, ox, oy, fn) {
  const Q = Pix(w, h); fn(Q); Q.kontur();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = Q.get(x, y); if (c >= 0) P.px(ox + x, oy + y, c); }
}
// ljus kant uppe/vänster och mörk nere/höger på allt som har färgen base
function bevel(P, base, li, dk) {
  const s = P.d.slice(), w = P.w, h = P.h, g = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : s[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (g(x, y) !== base) continue;
    if (g(x, y - 1) < 0 || g(x - 1, y) < 0) P.px(x, y, li); else if (g(x + 1, y) < 0 || g(x, y + 1) < 0) P.px(x, y, dk);
  }
}
function plankV(P, x, y, w, h, r, step = 4, off = 0) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (i + off) % step; P.px(x + i, y + j, k === step - 1 ? r[2] : k === 0 ? r[0] : r[1]); }
}
function plankH(P, x, y, w, h, r, step = 3) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j % step; P.px(x + i, y + j, k === step - 1 ? r[2] : k === 0 ? r[0] : r[1]); }
}
// stenmur: rader om 4, förskjutna stenar. r = [ljus, bas, fog]
function stoneWall(P, x, y, w, h, r, seed = 0) {
  for (let j = 0; j < h; j++) {
    const row = (j / 4) | 0, o = (row & 1) * 4;
    for (let i = 0; i < w; i++) {
      const bi = ((i + o) / 8) | 0, bx = (i + o) % 8, hb = hash(bi, row, seed + 3);
      let c = hb < 0.28 ? mix(r[1], r[2], 0.35) : hb > 0.8 ? mix(r[1], r[0], 0.4) : r[1];
      if (j % 4 === 3 || bx === 7) c = r[2]; else if (j % 4 === 0 && hb > 0.35) c = r[0];
      P.px(x + i, y + j, c);
    }
  }
}
// tak med tegelrader, kan smalna av uppåt. r = [ljus, bas, skugga, mörk]
function roofTrap(P, y, h, tl, tr, bl, br, r) {
  for (let j = 0; j < h; j++) {
    const u = h > 1 ? j / (h - 1) : 1, xl = Math.round(tl + (bl - tl) * u), xr = Math.round(tr + (br - tr) * u);
    for (let x = xl; x <= xr; x++) {
      const row = (j / 4) | 0, k = (x + (row & 1) * 3) % 6;
      let c = r[1]; if (j % 4 === 0) c = r[0]; else if (j % 4 === 3 || k === 5) c = r[2];
      if (x === xl) c = r[0]; if (x === xr) c = r[3]; if (j === h - 1) c = r[3];
      P.px(x, y + j, c);
    }
  }
}
function windowBox(P, x, y, w, h, lit) {
  P.rect(x, y, w, h, VI[0]); P.rect(x + 1, y + 1, w - 2, h - 2, lit ? GU[1] : VA[1]);
  P.px(x + 1, y + 1, lit ? GU[0] : VA[0]); P.px(x + 2, y + 1, lit ? GU[0] : VA[0]); P.px(x + 1, y + 2, lit ? GU[0] : VA[0]);
  if (w >= 6) P.rect(x + (w >> 1), y + 1, 1, h - 2, VI[1]);
  P.rect(x, y + h - 1, w, 1, VI[2]); P.rect(x + w - 1, y, 1, h, VI[1]);
}
function door(P, x, y, w, h, r, knob = GU[1]) {
  P.rect(x, y, w, h, r[3]); plankV(P, x + 1, y + 1, w - 2, h - 1, r, 3, 0);
  P.rect(x + 1, y + 1, w - 2, 1, r[2]); P.px(x + w - 3, y + (h >> 1), knob);
}
function awning(P, x, y, w, h, c1, c2) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let c = ((i / 3) | 0) & 1 ? c2 : c1;
    if (j === 0) c = mix(c, 0xffffff, 0.3); else if (j >= h - 2) c = mul(c, 0.84);
    if (j === h - 1 && i % 3 !== 1) continue;
    P.px(x + i, y + j, c);
  }
}

// =====================================================================================================
// MARKEN
// =====================================================================================================
// kantens djup längs varje sida (period 16, ändarna = 2 så att kanten löper obruten mellan rutor)
const DEP = [
  [2, 2, 3, 3, 2, 1, 1, 2, 2, 3, 2, 2, 1, 2, 2, 2],
  [2, 3, 2, 2, 1, 2, 2, 3, 3, 2, 2, 1, 2, 2, 3, 2],
  [2, 2, 1, 2, 2, 3, 3, 2, 2, 1, 2, 2, 3, 2, 2, 2],
  [2, 2, 2, 3, 2, 1, 2, 2, 3, 3, 2, 1, 1, 2, 2, 2],
];
// mask: N1 Ö2 S4 V8 NÖ16 SÖ32 SV64 NV128 (bit satt = grannen har samma mark). t < 0 utanför, t ≥ 0 inne.
function field(m, x, y, plus, R) {
  const tN = m & 1 ? 99 : y + 0.5 - (DEP[0][x & 15] + plus), tE = m & 2 ? 99 : 15.5 - x - (DEP[1][y & 15] + plus),
    tS = m & 4 ? 99 : 15.5 - y - (DEP[2][x & 15] + plus), tW = m & 8 ? 99 : x + 0.5 - (DEP[3][y & 15] + plus);
  const h = (a, b) => (a < R && b < R ? R - Math.hypot(R - a, R - b) : Math.min(a, b));
  let t = Math.min(h(tN, tW), h(tN, tE), h(tS, tW), h(tS, tE));
  const r = 2.5 + plus;
  if ((m & 9) === 9 && !(m & 128)) t = Math.min(t, Math.hypot(x + 0.5, y + 0.5) - r);
  if ((m & 3) === 3 && !(m & 16)) t = Math.min(t, Math.hypot(15.5 - x, y + 0.5) - r);
  if ((m & 6) === 6 && !(m & 32)) t = Math.min(t, Math.hypot(15.5 - x, 15.5 - y) - r);
  if ((m & 12) === 12 && !(m & 64)) t = Math.min(t, Math.hypot(x + 0.5, 15.5 - y) - r);
  return t;
}

const G0 = GR[1], GL = mix(G0, GR[0], 0.5), GM = mix(G0, GR[2], 0.5), GD = mix(G0, GR[2], 0.8), GF = mix(G0, GR[2], 0.24), GY = mix(G0, GU[1], 0.24);
const TEX = new Map();
function tex(kind, v) {
  const key = kind + v; let a = TEX.get(key); if (a) return a;
  a = new Int32Array(256);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < 16 && y < 16) a[(y << 4) | x] = c; };
  const h = (i, j, k) => hash(i + v * 31, j + v * 17, k);
  const at = (i, k, lo, n) => lo + ((h(i, k, k * 7 + 1) * n) | 0);
  if (kind === 'grass') {
    a.fill(G0);
    for (let i = 0; i < 4; i++) {                              // mjuka fläckar
      const cx = at(i, 41, 2, 12), cy = at(i, 43, 2, 12), c = i === 0 ? GY : GF;
      for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y) * 1.6 < 2.2 + h(cx + x, cy + y, 45) * 0.9) set(cx + x, cy + y, c);
    }
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) {   // strån
      const x = cx * 4 + ((h(cx, cy, 1) * 4) | 0), y = cy * 4 + ((h(cx, cy, 2) * 4) | 0);
      switch ((h(cx, cy, 3) * 9) | 0) {
        case 0: set(x, y, GL); set(x, y + 1, GM); break;
        case 1: set(x - 1, y, GL); set(x + 1, y, GR[0]); set(x, y + 1, GM); break;
        case 2: set(x, y, GM); set(x + 1, y - 1, GL); break;
        case 3: set(x, y - 1, GR[0]); set(x, y, GL); set(x, y + 1, GD); break;
        case 4: set(x, y, GD); set(x + 1, y, GD); break;
        case 5: set(x, y, GR[0]); break;
        case 6: set(x, y, GL); set(x + 1, y, GL); set(x + 1, y + 1, GM); break;
        default: break;
      }
    }
    const tx = at(7, 51, 3, 9), ty = at(8, 53, 4, 8);            // en tuva
    if (v % 4 !== 3) { set(tx - 2, ty, GL); set(tx - 1, ty - 1, GR[0]); set(tx - 1, ty, GR[2]); set(tx, ty - 2, GR[0]); set(tx, ty - 1, GL); set(tx, ty, GR[2]); set(tx + 1, ty - 1, GL); set(tx + 1, ty, GR[2]); set(tx + 2, ty, GM); set(tx, ty + 1, GR[3]); }
    const ex = at(9, 55, 3, 10), ey = at(10, 57, 3, 10);
    if (v === 2) { set(ex, ey, mix(ST[1], G0, 0.25)); set(ex + 1, ey, mix(ST[2], G0, 0.25)); set(ex, ey + 1, GR[2]); set(ex + 1, ey + 1, GR[2]); }
    if (v === 4 || v === 5) {                                     // blommor
      const pts = [[ex, ey], [(ex + 7) % 13 + 1, (ey + 5) % 12 + 2], [(ex + 3) % 12 + 2, (ey + 9) % 12 + 2]];
      pts.forEach(([x, y], i) => {
        if (v === 4) { set(x, y, GU[1]); set(x - 1, y, VI[0]); set(x + 1, y, VI[0]); set(x, y - 1, VI[0]); set(x, y + 1, VI[2]); set(x, y + 2, GR[3]); }
        else { set(x, y, i === 1 ? GU[0] : RO[0]); set(x, y + 1, GR[3]); if (i !== 1) set(x + 1, y, RO[1]); }
      });
    }
  } else if (kind === 'path') {
    const SB = JO[0], SL = mix(SB, 0xffffff, 0.2), SDK = mul(SB, 0.87), SG = mix(SB, ST[1], 0.45);
    a.fill(SB);
    for (let i = 0; i < 12; i++) set(at(i, 61, 0, 16), at(i, 67, 0, 16), SDK);
    for (let i = 0; i < 9; i++) { const x = at(i, 71, 0, 15), y = at(i, 73, 0, 16); set(x, y, SL); if (i < 4) set(x + 1, y, SL); }
    for (let i = 0; i < 3; i++) { const x = at(i, 79, 1, 13), y = at(i, 83, 1, 13); set(x, y, SL); set(x + 1, y, SG); set(x, y + 1, SDK); set(x + 1, y + 1, SDK); }
  } else if (kind === 'sand') {
    a.fill(SD[0]);
    for (let i = 0; i < 6; i++) { const x = at(i, 91, 0, 13), y = at(i, 93, 0, 16), n = 2 + ((h(i, 3, 95) * 3) | 0); for (let k = 0; k < n; k++) set(x + k, y, SD[1]); }
    for (let i = 0; i < 6; i++) set(at(i, 97, 0, 16), at(i, 99, 0, 16), 0xfff0c4);
    for (let i = 0; i < 3; i++) set(at(i, 101, 0, 16), at(i, 103, 0, 16), SD[2]);
    if (v === 1) { const x = at(1, 105, 3, 10), y = at(2, 107, 3, 10); set(x, y, VI[0]); set(x + 1, y, VI[1]); set(x, y + 1, SD[2]); set(x + 1, y + 1, SD[2]); }
  } else if (kind === 'mud') {
    const MB = mix(JO[3], JO[4], 0.4), ML = JO[3], MW = mix(MB, VA[0], 0.38);
    a.fill(MB);
    for (let i = 0; i < 6; i++) { const x = at(i, 111, 0, 13), y = at(i, 113, 0, 16); set(x, y, ML); set(x + 1, y, ML); if (i < 3) set(x + 2, y, ML); }
    for (let i = 0; i < 6; i++) { const x = at(i, 115, 0, 14), y = at(i, 117, 0, 16); set(x, y, JO[4]); set(x + 1, y, JO[4]); }
    for (let i = 0; i < 3; i++) { const x = at(i, 119, 1, 12), y = at(i, 121, 1, 14); set(x, y, MW); set(x + 1, y, MW); if (i === 0) set(x + 2, y, mix(MB, VA[0], 0.7)); set(x, y + 1, JO[4]); set(x + 1, y + 1, JO[4]); }
  } else if (kind === 'rock') {
    a.fill(ST[1]);
    for (let i = 0; i < 3; i++) { const cx = at(i, 131, 2, 11), cy = at(i, 133, 2, 11); for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) if (h(cx + x, cy + y, 135) < 0.8) set(cx + x, cy + y, ST[0]); }
    { let x = at(1, 137, 3, 9), y = at(2, 139, 2, 6); const dx = h(3, 4, 141) < 0.5 ? 1 : -1;               // en spricka
      for (let k = 0; k < 6; k++) { set(x, y, ST[2]); if (k === 2 || k === 4) x += dx; y++; } set(x + dx, y - 3, ST[2]); }
    { const x = at(4, 147, 2, 10), y = at(5, 149, 9, 4); set(x, y, ST[2]); set(x + 1, y, ST[2]); set(x + 2, y + 1, ST[2]); set(x, y - 1, ST[0]); set(x + 1, y - 1, ST[0]); }
    for (let i = 0; i < 3; i++) set(at(i, 143, 0, 16), at(i, 145, 0, 16), ST[2]);
  } else if (kind === 'water') {
    const WD = mix(VA[2], VA[3], 0.5);
    a.fill(VA[2]);
    for (let i = 0; i < 4; i++) { const x = at(i, 151, 0, 12), y = at(i, 153, 1, 14), n = 3 + ((h(i, 3, 155) * 2) | 0); for (let k = 0; k < n; k++) set(x + k, y, VA[1]); set(x + 1, y + 1, WD); set(x + 2, y + 1, WD); }
    if (v === 1) { const x = at(1, 157, 3, 10), y = at(2, 159, 3, 10); set(x, y, VA[0]); set(x - 1, y, VA[1]); set(x + 1, y, VA[1]); set(x, y - 1, VA[1]); set(x, y + 1, VA[1]); }
    else { set(at(3, 161, 1, 14), at(4, 163, 1, 14), VA[0]); }
  } else if (kind === 'locked') {
    const B0 = 0x2f5c2e, B1 = 0x24482a, L1 = GR[3], L2 = GR[4], L0 = GR[2];
    a.fill(B0);
    for (let i = 0; i < 10; i++) set(at(i, 171, 0, 16), at(i, 173, 0, 16), B1);
    for (let i = 0; i < 3; i++) {
      const cx = [4, 11, 7][i] + at(i, 175, 0, 2), cy = [4, 6, 11][i] + at(i, 177, 0, 2), r = 3.6 + ((h(i, 2, 179) * 2) | 0) * 0.6;
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
        const d = Math.hypot(x, y); if (d > r + 0.4) continue;
        const s = (x * 0.5 + y * 0.7) / r; set(cx + x, cy + y, s < -0.45 ? L1 : s < 0.25 ? L2 : B1);
      }
      set(cx - 1, cy - 2, L0); set(cx - 2, cy - 1, L0); set(cx - 2, cy - 2, L0); set(cx, cy - 3, L1); set(cx + 1, cy, L1);
    }
  }
  TEX.set(key, a); return a;
}

function drawGround(kind, v, m) {
  const P = Pix(16, 16);
  if (kind === 'grass' || kind === 'locked') { const a = tex(kind, v); for (let i = 0; i < 256; i++) P.px(i & 15, i >> 4, a[i]); return P.canvas(); }
  const inner = tex(kind, v & 3), gr = tex('grass', v & 3);
  const water = kind === 'water', plus = water ? 1 : 0, R = water ? 5 : kind === 'rock' ? 3 : 4;
  const tf = (x, y) => field(m, x, y, plus, R);
  const BANK1 = mix(SD[2], GR[3], 0.22), BANK2 = mix(SD[3], JO[3], 0.35);
  const rim = { path: [mix(JO[2], JO[3], 0.35), JO[1], mul(JO[0], 0.87)], sand: [SD[2], SD[1], SD[1]], mud: [JO[4], mix(JO[4], JO[3], 0.4), JO[4]] }[kind];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const t = tf(x, y), i = (y << 4) | x, hh = hash(x + v * 13, y + v * 7, 91); let c;
    if (water) {
      if (t < -2) c = t >= -3 && hh < 0.55 ? GR[3] : gr[i];
      else if (t < -1) c = BANK1;
      else if (t < 0) c = BANK2;
      else if (t < 1) c = hh < 0.72 ? VI[0] : VA[0];
      else if (t < 2) c = VA[1];
      else if (t < 3) c = hh < 0.4 ? VA[1] : inner[i];
      else c = inner[i];
    } else if (kind === 'rock') {
      if (t < -1) c = gr[i];
      else if (t < 0) c = tf(x, y - 1) >= 0 || tf(x - 1, y) >= 0 ? (hh < 0.6 ? GR[4] : GR[3]) : (hh < 0.5 ? GR[2] : gr[i]);
      else if (t < 1) c = tf(x, y - 1) < 0 || tf(x - 1, y) < 0 ? mix(ST[0], 0xffffff, 0.25) : ST[3];
      else if (t < 2) c = tf(x, y + 2) < 0 || tf(x + 2, y) < 0 ? ST[2] : inner[i];
      else c = inner[i];
    } else {
      if (t < -1) c = gr[i];
      else if (t < 0) c = tf(x, y + 1) >= 0 || tf(x + 1, y) >= 0 ? (hh < 0.6 ? GR[3] : GR[2]) : (hh < 0.45 ? GR[0] : hh < 0.8 ? GR[2] : GL);
      else if (t < 1) c = tf(x, y - 1) < 0 || tf(x - 1, y) < 0 ? rim[0] : rim[1];
      else if (t < 2) c = hh < 0.6 ? rim[2] : inner[i];
      else c = inner[i];
    }
    P.px(x, y, c);
  }
  return P.canvas();
}

export function groundTile(kind, x = 0, y = 0, nb) {
  if (kind === 'grass') {
    const h = hash(x, y, 11), v = h < 0.3 ? 0 : h < 0.55 ? 1 : h < 0.74 ? 2 : h < 0.9 ? 3 : h < 0.95 ? 4 : 5;
    return cached('g:grass:' + v, () => drawGround('grass', v, 255));
  }
  const v = (hash(x, y, 11) * 4) | 0;
  if (kind === 'locked') return cached('g:locked:' + v, () => drawGround('locked', v, 255));
  if (!TEXKINDS.has(kind)) kind = 'path';
  let m = 255;
  if (nb) {
    m = (nb.n ? 1 : 0) | (nb.e ? 2 : 0) | (nb.s ? 4 : 0) | (nb.w ? 8 : 0) | (nb.ne ? 16 : 0) | (nb.se ? 32 : 0) | (nb.sw ? 64 : 0) | (nb.nw ? 128 : 0);
    if ((m & 3) !== 3) m |= 16; if ((m & 6) !== 6) m |= 32; if ((m & 12) !== 12) m |= 64; if ((m & 9) !== 9) m |= 128;   // diagonalen spelar bara roll i ett innerhörn
  }
  return cached('g:' + kind + ':' + v + ':' + m, () => drawGround(kind, v, m));
}
const TEXKINDS = new Set(['path', 'water', 'sand', 'mud', 'rock']);

// =====================================================================================================
// STAKET  (16×24, rutan är de nedersta 16 raderna; staketlinjen står på rad 19–20)
// =====================================================================================================
const sline = (P, x0, x1, y) => { for (let x = x0; x <= x1; x++) P.px(x, y, SKUGGA, 0.24); };

function woodFence(P, n, e, s, w) {
  if (n) for (let y = 0; y <= 8; y++) { P.px(7, y, TR[1]); P.px(8, y, TR[3]); }
  const rail = (x0, x1) => { for (const y of [10, 14]) { P.rect(x0, y, x1 - x0 + 1, 1, TR[0]); P.rect(x0, y + 1, x1 - x0 + 1, 1, TR[2]); } };
  if (w) rail(0, 6); if (e) rail(9, 15);
  P.rect(6, 7, 4, 13, TR[1]); P.rect(6, 7, 1, 13, TR[0]); P.rect(9, 7, 1, 13, TR[3]); P.rect(6, 7, 3, 1, TR[0]); P.rect(6, 19, 4, 1, TR[3]);
  P.px(7, 12, TR[2]); P.px(8, 16, TR[2]);
  if (s) for (let y = 20; y <= 23; y++) { P.px(7, y, TR[1]); P.px(8, y, TR[3]); }
  P.kontur();
  if (w) sline(P, 0, 4, 21); if (e) sline(P, 11, 15, 21);
}
function stoneFence(P, n, e, s, w) {
  const TOPL = mix(ST[0], 0xffffff, 0.3), FR = [ST[1], ST[2], ST[3]];
  const nsTop = (y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = 5; x <= 10; x++) P.px(x, y, x === 5 ? TOPL : x === 10 ? ST[2] : (y & 3) === 2 ? ST[1] : ST[0]); };
  const ew = (x0, x1) => {
    for (let x = x0; x <= x1; x++) { P.px(x, 8, TOPL); P.px(x, 9, (x & 7) === 3 ? ST[1] : ST[0]); P.px(x, 10, ST[0]); }
    stoneWall(P, x0, 11, x1 - x0 + 1, 10, FR, x0); P.rect(x0, 20, x1 - x0 + 1, 1, ST[3]);
  };
  if (n) nsTop(0, 10);
  if (w) ew(0, 4); if (e) ew(11, 15);
  ew(5, 10); P.px(5, 9, ST[0]);
  if (!s) { P.rect(5, 11, 1, 10, ST[0]); P.rect(10, 11, 1, 10, ST[3]); }
  const straight = (e && w && !n && !s) || (n && s && !e && !w);
  if (!straight) {                                             // hörnpelare med lock
    P.rect(4, 5, 8, 3, ST[0]); P.rect(4, 5, 8, 1, TOPL); P.rect(4, 5, 1, 3, TOPL); P.rect(11, 5, 1, 3, ST[1]);
    P.rect(4, 8, 8, 3, ST[1]); P.rect(4, 10, 8, 1, ST[3]); P.rect(11, 8, 1, 3, ST[2]); P.rect(4, 8, 1, 2, ST[0]);
  }
  if (s) nsTop(n || !straight ? 11 : 8, 23);
  P.kontur();
  if (w) sline(P, 0, 3, 22); if (e) sline(P, 12, 15, 22); if (!s) sline(P, 5, 10, 22);
}
const hazard = (x, y) => (((x + y) >> 1) & 1 ? GU[1] : 0x4a3a34);
function steelFence(P, n, e, s, w) {
  if (n) for (let y = 0; y <= 1; y++) { P.px(7, y, STAL[1]); P.px(8, y, STAL[3]); }
  const seg = (x0, x1) => {
    for (let x = x0; x <= x1; x++) {
      for (let y = 5; y <= 17; y++) { if (y % 3 === 1) P.px(x, y, STAL[1]); else if ((x & 3) === 1) P.px(x, y, STAL[2]); }
      P.px(x, 2, mix(hazard(x, 2), 0xffffff, 0.25)); P.px(x, 3, hazard(x, 3)); P.px(x, 4, mul(hazard(x, 4), 0.8));
      P.px(x, 18, STAL[1]); P.px(x, 19, STAL[3]);
    }
  };
  if (w) seg(0, 5); if (e) seg(10, 15);
  P.rect(6, 1, 4, 19, STAL[1]); P.rect(6, 1, 1, 19, STAL[0]); P.rect(9, 1, 1, 19, STAL[3]); P.rect(6, 19, 4, 1, STAL[3]);
  P.rect(6, 1, 4, 4, GU[1]); P.rect(6, 1, 3, 1, GU[0]); P.rect(6, 1, 1, 4, GU[0]); P.rect(9, 1, 1, 4, GU[2]); P.rect(6, 4, 4, 1, GU[3]);
  P.px(7, 8, STAL[3]); P.px(7, 14, STAL[3]);
  if (s) for (let y = 20; y <= 23; y++) { P.px(7, y, STAL[1]); P.px(8, y, STAL[3]); }
  P.kontur();
  if (w) sline(P, 0, 4, 21); if (e) sline(P, 11, 15, 21);
}
function gateFence(P, level, n, e, s, w) {
  const horiz = e || w || !(n || s);
  if (horiz) {
    if (level === 1) {
      P.rect(3, 9, 10, 10, TR[1]); plankV(P, 3, 9, 10, 10, [PP[1], TR[0], TR[1]], 3, 1);
      P.rect(3, 10, 10, 1, TR[2]); P.rect(3, 17, 10, 1, TR[2]); P.linje(4, 16, 11, 11, TR[2]); P.px(11, 14, GU[1]); P.px(11, 13, GU[0]);
      for (const x of [0, 13]) { P.rect(x, 5, 3, 15, TR[1]); P.rect(x, 5, 1, 15, TR[0]); P.rect(x + 2, 5, 1, 15, TR[3]); P.rect(x, 5, 2, 1, TR[0]); P.rect(x, 19, 3, 1, TR[3]); }
    } else if (level === 2) {
      P.rect(4, 8, 8, 13, TR[2]); plankV(P, 4, 9, 8, 12, [TR[0], TR[1], TR[2]], 4, 0); P.rect(4, 8, 8, 1, TR[3]);
      P.rect(4, 11, 8, 1, ST[4]); P.rect(4, 17, 8, 1, ST[4]); P.px(10, 14, GU[1]); P.px(10, 15, GU[2]);
      for (const x of [0, 12]) { stoneWall(P, x, 7, 4, 14, [ST[0], ST[1], ST[2]], x + 2); P.rect(x, 20, 4, 1, ST[3]); P.rect(x, 4, 4, 3, ST[0]); P.rect(x, 4, 4, 1, mix(ST[0], 0xffffff, 0.3)); P.rect(x, 6, 4, 1, ST[2]); P.rect(x + 3, 7, 1, 13, ST[2]); }
    } else {
      P.rect(3, 4, 10, 16, STAL[2]); P.rect(4, 5, 8, 14, STAL[1]); P.rect(4, 5, 8, 1, STAL[0]); P.rect(7, 5, 1, 14, STAL[2]); P.rect(8, 5, 1, 14, STAL[0]);
      for (let y = 9; y <= 12; y++) for (let x = 3; x <= 12; x++) P.px(x, y, hazard(x, y));
      P.px(6, 15, STAL[3]); P.px(9, 15, STAL[3]); P.rect(4, 18, 8, 1, STAL[2]);
      for (const x of [0, 13]) { P.rect(x, 1, 3, 19, STAL[1]); P.rect(x, 1, 1, 19, STAL[0]); P.rect(x + 2, 1, 1, 19, STAL[3]); P.rect(x, 1, 3, 3, GU[1]); P.px(x, 1, GU[0]); P.rect(x, 3, 3, 1, GU[3]); P.px(x + 1, 0, RO[1]); }
    }
    P.kontur(); sline(P, 0, 15, level === 2 ? 22 : 21);
    return;
  }
  // grind i ett staket som går uppifrån och ner: dörrbladet syns från kanten mellan två stolpar
  const post = level === 1 ? [TR[0], TR[1], TR[3]] : level === 2 ? [mix(ST[0], 0xffffff, 0.3), ST[0], ST[2]] : [STAL[0], STAL[1], STAL[3]];
  const leaf = level === 3 ? [STAL[0], STAL[1], STAL[2]] : [PP[1], TR[0], TR[2]];
  const top = level === 3 ? 1 : 5;
  if (n) for (let y = 0; y < top; y++) { P.px(7, y, post[1]); P.px(8, y, post[2]); }
  for (let y = top + 3; y <= 18; y++) { P.px(6, y, leaf[0]); P.px(7, y, leaf[1]); P.px(8, y, leaf[1]); P.px(9, y, leaf[2]); if ((y - top) % 4 === 0) P.rect(6, y, 4, 1, leaf[2]); }
  if (level === 3) for (let y = 9; y <= 12; y++) for (let x = 6; x <= 9; x++) P.px(x, y, hazard(x, y));
  P.px(9, 13, GU[1]); P.px(9, 14, GU[2]);
  for (const y of [top, 18]) { P.rect(5, y, 6, 4, post[1]); P.rect(5, y, 6, 1, post[0]); P.rect(5, y, 1, 4, post[0]); P.rect(10, y, 1, 4, post[2]); P.rect(5, y + 3, 6, 1, post[2]); }
  if (level === 3) { P.rect(5, top, 6, 2, GU[1]); P.rect(5, 18, 6, 2, GU[1]); P.px(5, top, GU[0]); P.px(5, 18, GU[0]); }
  if (s) for (let y = 22; y <= 23; y++) { P.px(7, y, post[1]); P.px(8, y, post[2]); }
  P.kontur();
}

export function fenceTile(level, mask, gate = false) {
  level = level === 2 || level === 3 ? level : 1; mask = mask || {};
  const n = !!mask.n, e = !!mask.e, s = !!mask.s, w = !!mask.w, m = (n ? 1 : 0) | (e ? 2 : 0) | (s ? 4 : 0) | (w ? 8 : 0);
  return cached('f:' + level + ':' + m + ':' + (gate ? 1 : 0), () => {
    const P = Pix(16, 24);
    if (gate) gateFence(P, level, n, e, s, w);
    else if (level === 1) woodFence(P, n, e, s, w);
    else if (level === 2) stoneFence(P, n, e, s, w);
    else steelFence(P, n, e, s, w);
    return P.canvas();
  });
}

// =====================================================================================================
// OBJEKT
// =====================================================================================================
// lövkrona av överlappande klot: [cx, cy, rx, ry?]. Senare klot ligger framför.
function krona(P, cl, ramp, seed) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [cx, cy, rx, ry = rx] of cl) { x0 = Math.min(x0, cx - rx); x1 = Math.max(x1, cx + rx); y0 = Math.min(y0, cy - ry); y1 = Math.max(y1, cy + ry); }
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, hw = (x1 - x0) / 2, hh = (y1 - y0) / 2;
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
    let k = -1;
    for (let i = 0; i < cl.length; i++) { const [cx, cy, rx, ry = rx] = cl[i]; if (((x - cx) / (rx + 0.4)) ** 2 + ((y - cy) / (ry + 0.4)) ** 2 <= 1) k = i; }
    if (k < 0) continue;
    const [cx, cy, rx, ry = rx] = cl[k];
    const s = ((x - cx) / rx) * 0.42 + ((y - cy) / ry) * 0.6 + ((x - mx) / hw) * 0.28 + ((y - my) / hh) * 0.45;
    let t = s < -0.66 ? 0 : s < -0.26 ? 1 : s < 0.3 ? 2 : s < 0.74 ? 3 : 4;
    const h = hash(x, y, seed); if (h < 0.07 && t > 0) t--; else if (h > 0.94 && t < 4) t++;
    P.px(x, y, ramp[t]);
  }
}
function stam(P, x, y0, y1, w) {
  for (let y = y0; y <= y1; y++) for (let i = 0; i < w; i++) {
    let c = i === 0 ? TR[1] : i === w - 1 ? TR[3] : TR[2]; if (y < y0 + 2) c = mul(c, 0.74); if ((y * 2 + i * 3) % 7 === 0 && i > 0 && i < w - 1) c = TR[3];
    P.px(x + i, y, c);
  }
  P.px(x - 1, y1, TR[2]); P.px(x + w, y1, TR[4]);
}
function sten(P, cx, cy, rx, ry, seed, ramp = ST) {
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    const nx = (x - cx) / (rx + 0.5), ny = (y - cy) / (ry + 0.5), a = Math.atan2(ny, nx);
    const bump = 1 + 0.1 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 5 + seed * 2.3);
    const d = (Math.abs(nx) ** 2.5 + Math.abs(ny) ** 2.5) ** 0.4 / bump; if (d > 1 || y > cy + ry) continue;
    const s = nx * 0.55 + ny * 0.85; let t = s < -0.5 ? 0 : s < 0.0 ? 1 : s < 0.5 ? 2 : 3;
    if (ny < -0.3 && t === 1 && hash(x >> 1, y, seed) < 0.6) t = 0;
    P.px(x, y, ramp[t]);
  }
}
// ormbunks- eller palmblad: en böjd linje med småblad
function blad(P, x0, y0, x1, y1, lift, ramp, fj = 1) {
  const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - lift, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = Math.round((1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1), y = Math.round((1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1);
    if (fj && t > 0.15) { P.px(x, y + 1, ramp[3]); if (i % 2 === 0) P.px(x, y + 2, ramp[3]); if (i % 2 === 1 && t < 0.9) P.px(x, y - 1, ramp[1]); }
    P.px(x, y, t < 0.5 ? ramp[2] : ramp[1]); if (t > 0.3 && t < 0.8 && i % 3 === 0) P.px(x, y, ramp[0]);
  }
}

const IC = {   // skyltarnas bilder, 10×9
  fries: { rows: ['.y.y.yy.y.', '.y.yyyy.y.', '.yyYyyYyy.', '.YyYyYyYy.', '.rrrrrrrr.', '.rRrwwrRr.', '..rrwwrr..', '..rRrrRr..', '...rrrr...'], pal: { y: GU[1], Y: GU[2], r: RO[1], R: RO[2], w: VI[0] } },
  drink: { rows: ['.......s..', '......s...', '.wwwwwsww.', '.oooooooo.', '.oYooooor.', '..oyrroo..', '..oYooor..', '..oooooo..', '...orrr...'], pal: { s: RO[1], w: VI[0], o: 0xf08030, r: RO[2], Y: GU[0], y: GU[1] } },
  ice: { rows: ['...pppp...', '..pPpppp..', '..ppppqq..', '.wWwwwwww.', '.wwwwwwvv.', '..cCcccd..', '...cCcd...', '...cccd...', '....cd....'], pal: { p: 0xff9cb8, P: 0xffd0dc, q: 0xe0708c, w: VI[0], W: 0xffffff, v: VI[2], c: GU[2], C: GU[1], d: GU[3] } },
  cocoa: { rows: ['...v..v...', '....v..v..', '..WWWWWW..', '..WttttW..', '..RRRRRRr.', '..RWRRRR.r', '..RRRRRRr.', '..mRRRRm..', '...mmmm...'], pal: { v: VI[1], W: VI[0], t: JO[2], R: RO[1], r: RO[2], m: RO[2] } },
  dino: { rows: ['.....gggg.', '....ggkgg.', '....ggggg.', 'G...gggy..', 'gG..ggyy..', '.gggggyy..', '..gggggy..', '..gG.gG...', '..gg.gg...'], pal: { g: 0x6cc05a, G: 0x3f8438, k: 0x2e2024, y: GU[0] } },
};
function skylt(P, cx, y, icon) {
  stamp(P, 14, 13, cx - 7, y, (Q) => {
    Q.rect(0, 0, 14, 11, TR[2]); Q.rect(1, 1, 12, 9, PP[0]); Q.rect(1, 9, 12, 1, PP[2]); Q.rect(12, 1, 1, 9, PP[1]); Q.rect(0, 0, 14, 1, TR[0]); Q.rect(0, 10, 14, 1, TR[3]);
    art(Q, 2, 1, IC[icon].rows, IC[icon].pal);
    Q.rect(2, 11, 2, 2, TR[3]); Q.rect(10, 11, 2, 2, TR[3]);
  });
}

// kiosk 32×46: skylt, tak, markis, lucka med säljare och disk
function kiosk(P, o) {
  const wr = o.wall;
  if (o.stone) stoneWall(P, 3, 23, 26, 21, wr, 5); else plankV(P, 3, 23, 26, 21, wr, 4, 1);
  P.rect(28, 23, 1, 21, wr[2]); P.rect(3, 23, 1, 21, wr[0]); P.rect(3, 42, 26, 2, wr[3]); P.rect(3, 42, 26, 1, wr[2]);
  P.rect(3, 23, 26, 2, mul(wr[2], 0.86));                               // markisens skugga
  P.rect(5, 25, 22, 9, wr[3]); P.rect(6, 25, 20, 9, DARK); P.rect(6, 25, 20, 1, mul(DARK, 0.7));
  for (let i = 0; i < 7; i++) { if (i >= 2 && i <= 4) continue; const x = 7 + i * 3, c = o.items[i % o.items.length]; P.px(x, 27, mix(c, 0xffffff, 0.3)); P.px(x, 28, c); P.px(x + 1, 28, mul(c, 0.75)); }
  P.rect(7, 29, 5, 1, TR[3]); P.rect(20, 29, 5, 1, TR[3]);
  // säljaren
  const H = PAL.hud[o.vend];
  P.rect(13, 28, 6, 4, H[0]); P.rect(18, 28, 1, 4, H[1]); P.rect(13, 27, 6, 1, o.c1); P.rect(14, 26, 4, 1, mix(o.c1, 0xffffff, 0.25)); P.rect(13, 28, 6, 1, mul(o.c1, 0.8));
  P.px(14, 30, 0x2e2024); P.px(17, 30, 0x2e2024); P.px(13, 31, mix(H[0], RO[0], 0.5)); P.px(18, 31, mix(H[1], RO[0], 0.4));
  P.rect(12, 32, 8, 2, VI[0]); P.rect(15, 32, 2, 2, o.c1); P.rect(19, 32, 1, 2, VI[2]);
  // disk
  P.rect(4, 34, 24, 1, TR[0]); P.rect(4, 35, 24, 1, TR[2]); P.rect(4, 36, 24, 1, wr[2]); P.px(4, 34, PP[0]);
  if (o.counter) o.counter(P);
  if (o.under) o.under(P);
  roofTrap(P, 11, 7, 5, 26, 2, 29, o.roof);
  awning(P, 1, 17, 30, 7, o.c1, o.c2);
  if (o.top) o.top(P);
  skylt(P, 16, 0, o.icon);
}

function trexStaty(Q) {
  art(Q, 0, 0, [
    '................#####...',
    '..............#########.',
    '.............####o######',
    '.............###########',
    '.............#######....',
    '.............##########.',
    '.............#######....',
    '............######......',
    '...........#######......',
    '..........##########....',
    '#........###########.#..',
    '##......#############...',
    '.###..##############....',
    '..#################.....',
    '...###############......',
    '.....############.......',
    '.......#########........',
    '........####.###........',
    '........###..###........',
    '........###...##........',
    '........##....##........',
    '.......####..####.......',
  ], { '#': ST[1], o: ST[4] });
  bevel(Q, ST[1], ST[0], ST[2]);
  Q.px(20, 4, ST[3]); Q.px(22, 4, ST[3]); Q.px(18, 4, ST[3]);
  Q.px(12, 12, ST[2]); Q.px(13, 13, ST[2]); Q.px(15, 11, ST[0]); Q.px(10, 12, GR[3]); Q.px(9, 12, GR[2]); Q.px(11, 11, GR[2]); Q.px(4, 13, GR[3]);
}
function skalle(Q) {   // triceratopsskalle framifrån, 24×18
  const cx = 11.5;
  ell(Q, cx, 7, 11, 6.6, (nx, ny) => (nx * 0.5 + ny * 0.7 < -0.35 ? PP[0] : PP[1]));
  ell(Q, cx, 7.3, 8.6, 4.6, PP[2]);
  ell(Q, 6.5, 6, 2.2, 2.2, PP[3]); ell(Q, 16.5, 6, 2.2, 2.2, PP[3]);
  for (let i = 0; i < 9; i++) { const a = Math.PI * (1.08 + (i * 0.84) / 8), x = Math.round(cx + Math.cos(a) * 11.2), y = Math.round(7 + Math.sin(a) * 6.8); Q.px(x, y, VI[0]); Q.px(x, y - 1, PP[1]); }
  for (let y = 6; y <= 17; y++) { const hw = 5.2 - (y - 6) * 0.3; for (let x = Math.ceil(cx - hw); x <= Math.floor(cx + hw); x++) Q.px(x, y, x > cx + hw - 1.6 ? PP[2] : x < cx - hw + 1.2 ? VI[0] : PP[0]); }
  Q.rect(8, 9, 2, 2, JO[4]); Q.rect(14, 9, 2, 2, JO[4]); Q.px(8, 9, JO[3]); Q.px(14, 9, JO[3]);
  const horn = (pts, sx) => { for (let i = 0; i < pts.length - 1; i++) { Q.linje(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], VI[0]); Q.linje(pts[i][0] + sx, pts[i][1], pts[i + 1][0] + sx, pts[i + 1][1], sx > 0 ? PP[2] : VI[0]); } };
  horn([[7, 8], [5, 4], [4, 0]], 1); horn([[15, 8], [17, 4], [18, 0]], 1);
  Q.rect(11, 11, 2, 2, VI[0]); Q.px(11, 10, VI[0]); Q.px(12, 12, PP[2]); Q.rect(10, 13, 4, 1, PP[2]);
  Q.px(10, 15, PP[3]); Q.px(13, 15, PP[3]); Q.rect(10, 17, 4, 1, PP[3]);
}

const OBJ = {
  // ---------- natur ----------
  tree_oak: { w: 26, h: 34, fw: 1, fh: 1, draw(P) {
    stam(P, 11, 21, 31, 4); P.linje(11, 23, 8, 19, TR[3]); P.linje(14, 23, 17, 19, TR[4]);
    krona(P, [[8, 13, 6], [18, 13, 6], [13, 8, 7], [8, 18, 5], [18, 18, 5], [13, 15, 7]], LOV, 3);
    P.kontur(); skug(P, 13, 32, 9, 2);
  } },
  tree_conifer: { w: 20, h: 36, fw: 1, fh: 1, draw(P) {
    P.rect(9, 28, 2, 6, TR[2]); P.rect(10, 28, 1, 6, TR[3]); P.px(8, 33, TR[2]); P.px(11, 33, TR[4]);
    for (let k = 3; k >= 0; k--) {
      const top = 1 + k * 6, hwB = 4 + k * 1.8;
      for (let j = 0; j < 10; j++) {
        const hw = Math.max(1, Math.round(((j + 1) / 10) * hwB)), xl = 10 - hw, xr = 9 + hw;
        for (let x = xl; x <= xr; x++) {
          const u = (x - xl) / Math.max(1, xr - xl); let c = u < 0.25 ? BARR[1] : u < 0.62 ? BARR[2] : BARR[3];
          if (j >= 8) { c = j === 9 ? BARR[4] : BARR[3]; if (j === 9 && (x + k) % 2 === 0) continue; }
          if (j < 8 && u < 0.4 && (x + j * 2) % 5 === 0) c = BARR[0];
          P.px(x, top + j, c);
        }
      }
    }
    P.px(9, 1, BARR[0]); P.px(9, 0, BARR[1]); P.px(10, 0, BARR[2]);
    P.kontur(); skug(P, 10, 34, 7, 2);
  } },
  tree_palm: { w: 30, h: 38, fw: 1, fh: 1, draw(P) {
    const PALM = [0xd0ec7c, 0x9fd45a, 0x66ac46, 0x3f8438, 0x2c6430];
    for (let y = 35; y >= 12; y--) {
      const k = (35 - y) / 23, x = 13 + Math.round(3.4 * k * k), w = y > 32 ? 4 : 3;
      for (let i = 0; i < w; i++) P.px(x + i - (w === 4 ? 1 : 0), y, (y % 3 === 0) ? TR[3] : i === 0 ? TR[0] : i === w - 1 ? TR[3] : TR[1]);
    }
    const tx = 17, ty = 11;
    for (const [dx, dy, l] of [[-13, 5, 5], [12, 6, 5], [-11, -3, 4], [11, -4, 4], [-5, -9, 3], [6, -9, 3], [-8, 10, 6], [8, 11, 6]]) blad(P, tx, ty, tx + dx, ty + dy, l, PALM);
    blad(P, tx, ty, tx, ty - 10, 0, PALM, 0);
    P.rect(tx - 2, ty - 1, 5, 3, PALM[2]); P.px(tx - 1, ty - 1, PALM[0]);
    P.rect(tx - 2, ty + 2, 2, 2, TR[3]); P.px(tx - 2, ty + 2, TR[1]); P.rect(tx + 1, ty + 2, 2, 2, TR[4]); P.px(tx + 1, ty + 2, TR[2]);
    P.kontur(); skug(P, 14, 36, 7, 2);
  } },
  park_tree: { w: 22, h: 31, fw: 1, fh: 1, draw(P) {
    const PK = [0xd4ee80, 0xa8d65a, 0x7cbc48, 0x56983c, 0x3a7432];
    stam(P, 10, 18, 27, 3);
    krona(P, [[7, 12, 5], [15, 12, 5], [11, 7, 6], [11, 12, 8, 7]], PK, 9);
    for (let i = 0; i < 9; i++) { const x = 4 + ((hash(i, 3, 5) * 15) | 0), y = 2 + ((hash(i, 7, 5) * 15) | 0); if (P.get(x, y) >= 0 && P.get(x + 1, y) >= 0) { P.px(x, y, 0xffd8e0); P.px(x + 1, y, 0xff9cb8); P.px(x, y + 1, 0xff9cb8); } }
    for (let x = 5; x <= 16; x++) { const e = x === 5 || x === 16; P.px(x, 27, e ? ST[1] : ST[0]); P.px(x, 28, (x & 3) === 0 ? ST[3] : ST[1]); P.px(x, 29, ST[2]); }
    P.rect(7, 26, 8, 1, JO[3]); P.rect(10, 26, 3, 1, TR[2]);
    P.kontur(); skug(P, 11, 29, 9, 2);
  } },
  fern: { w: 20, h: 15, fw: 1, fh: 1, draw(P) {
    const F = [0xb0e67c, 0x74c45c, 0x48a24c, 0x2e7c40, 0x205a34];
    for (const [dx, dy, l] of [[-9, -2, 5], [9, -2, 5], [-6, -8, 3], [6, -8, 3], [-3, -11, 1], [3, -11, 1], [0, -8, 0]]) blad(P, 10, 12, 10 + dx, 12 + dy, l, F);
    P.rect(9, 11, 3, 2, F[3]);
    P.kontur(); skug(P, 10, 13, 7, 1);
  } },
  bush: { w: 18, h: 14, fw: 1, fh: 1, draw(P) {
    krona(P, [[5, 8, 4], [13, 8, 4], [9, 6, 5], [9, 9, 6, 3]], LOV, 21);
    for (const [x, y] of [[5, 6], [12, 5], [9, 9], [14, 9], [4, 10]]) { P.px(x, y, RO[1]); P.px(x, y - 1, RO[0]); }
    P.kontur(); skug(P, 9, 12, 8, 1);
  } },
  rock_small: { w: 16, h: 12, fw: 1, fh: 1, draw(P) {
    sten(P, 7, 6, 6, 4, 2); sten(P, 12, 8, 2.5, 2, 5);
    P.px(5, 6, ST[2]); P.px(6, 7, ST[2]); P.px(3, 4, GR[2]); P.px(4, 3, GR[1]);
    P.kontur(); skug(P, 8, 10, 7, 1);
  } },
  rock_big: { w: 32, h: 28, fw: 2, fh: 2, draw(P) {
    sten(P, 20, 13, 9, 9, 1.3); sten(P, 10, 15, 8, 9, 4.1); sten(P, 17, 20, 10, 5, 2.2);
    P.linje(9, 9, 11, 14, ST[3]); P.linje(11, 14, 10, 17, ST[3]); P.linje(22, 8, 21, 12, ST[3]); P.px(22, 13, ST[3]);
    for (const [x, y] of [[5, 9], [6, 8], [7, 8], [16, 5], [17, 5], [15, 6], [25, 9]]) P.px(x, y, GR[2]); P.px(6, 9, GR[3]); P.px(16, 6, GR[3]);
    P.kontur(); skug(P, 16, 25, 15, 2);
  } },
  cactus: { w: 16, h: 24, fw: 1, fh: 1, draw(P) {
    const col = (x, y0, y1, c) => { for (let y = y0; y <= y1; y++) P.px(x, y, c); };
    col(6, 4, 21, KAKT[0]); col(7, 3, 21, KAKT[1]); col(8, 3, 21, KAKT[2]); col(9, 4, 21, KAKT[3]);
    col(2, 8, 13, KAKT[0]); col(3, 7, 14, KAKT[1]); P.rect(4, 12, 2, 2, KAKT[1]); P.rect(4, 14, 2, 1, KAKT[3]); P.px(3, 14, KAKT[3]);
    col(12, 10, 16, KAKT[1]); col(13, 11, 16, KAKT[3]); P.rect(10, 15, 2, 2, KAKT[2]); P.rect(10, 17, 4, 1, KAKT[3]);
    for (let y = 6; y < 21; y += 3) { P.px(6, y, VI[0]); P.px(8, y + 1, KAKT[0]); }
    P.px(2, 10, VI[0]); P.px(12, 13, VI[0]);
    P.px(7, 2, 0xff9cb8); P.px(8, 2, 0xe0708c); P.px(7, 1, 0xffd0dc); P.px(2, 7, 0xff9cb8);
    P.kontur(); skug(P, 8, 22, 6, 1);
  } },
  flowers: { w: 18, h: 13, fw: 1, fh: 1, draw(P) {
    ell(P, 9, 9, 8, 2.6, (nx, ny) => (ny < -0.2 ? GR[2] : GR[3]));
    for (let i = 0; i < 6; i++) { P.px(2 + i * 3, 8, GR[1]); P.px(3 + i * 3, 10, GR[4]); }
    const cols = [RO[1], VI[0], LI[1], 0xff9cb8, GU[1], RO[0]];
    [[3, 6], [7, 4], [11, 5], [15, 7], [5, 9], [10, 9], [13, 9]].forEach(([x, y], i) => {
      const c = cols[i % cols.length]; P.px(x, y + 2, GR[4]); P.px(x, y + 1, GR[3]);
      P.px(x - 1, y, c); P.px(x + 1, y, mul(c, 0.82)); P.px(x, y - 1, mix(c, 0xffffff, 0.35)); P.px(x, y + 1, mul(c, 0.82)); P.px(x, y, c === GU[1] ? RO[1] : GU[1]);
    });
    P.kontur(); skug(P, 9, 11, 8, 1);
  } },
  // ---------- i inhägnaden ----------
  trough: { w: 18, h: 13, fw: 1, fh: 1, frames: 3, draw(P, f) {
    P.rect(2, 10, 2, 2, TR[3]); P.rect(14, 10, 2, 2, TR[4]);
    P.rect(1, 3, 16, 1, TR[1]); P.rect(2, 4, 14, 2, TR[4]); P.rect(1, 4, 1, 2, TR[1]); P.rect(16, 4, 1, 2, TR[2]);
    P.rect(1, 6, 16, 1, TR[0]); plankH(P, 1, 7, 16, 3, [TR[1], TR[1], TR[2]], 3); P.rect(1, 9, 16, 1, TR[3]); P.rect(16, 6, 1, 4, TR[3]); P.px(5, 7, TR[2]); P.px(11, 8, TR[2]); P.px(1, 6, PP[0]);
    if (f > 0) {
      const top = f === 1 ? 4 : 2;
      for (let x = 2; x <= 15; x++) {
        const y0 = f === 1 ? 4 : Math.max(1, Math.round(2 + Math.abs(x - 8.5) * 0.28));
        for (let y = y0; y <= 5; y++) { const h = hash(x, y, 31); P.px(x, y, h < 0.3 ? GR[0] : h < 0.6 ? GR[2] : h < 0.8 ? GR[3] : h < 0.9 ? GU[1] : RO[1]); }
      }
      if (f === 2) { P.px(5, 1, GR[1]); P.px(11, 1, GR[2]); P.px(8, 0, GR[0]); P.px(top + 6, 1, GR[1]); }
    }
    P.kontur(); skug(P, 9, 11, 8, 1);
  } },
  nest: { w: 18, h: 13, fw: 1, fh: 1, frames: 2, draw(P, f) {
    const tw = (nx, ny, x, y) => { const h = hash(x, y, 77); return h < 0.22 ? TR[0] : h < 0.5 ? TR[1] : h < 0.82 ? TR[2] : SD[1]; };
    ell(P, 9, 8, 8, 3.6, (nx, ny, x, y) => (ny > 0.35 ? (hash(x, y, 79) < 0.5 ? TR[3] : TR[2]) : tw(nx, ny, x, y)));
    ell(P, 9, 6.5, 5.6, 2.2, (nx, ny, x, y) => (hash(x, y, 81) < 0.3 ? TR[3] : TR[4]));
    P.px(1, 6, TR[1]); P.px(0, 5, TR[2]); P.px(17, 7, TR[2]); P.px(14, 4, SD[1]); P.px(4, 4, TR[1]); P.px(3, 3, TR[2]);
    if (f > 0) {
      const egg = (cx, cy, sp) => { ell(P, cx, cy, 1.7, 2.3, (nx, ny) => (nx * 0.5 + ny * 0.6 > 0.3 ? PP[2] : nx + ny < -0.6 ? 0xffffff : PP[0])); P.px(Math.round(cx), Math.round(cy), sp); P.px(Math.round(cx) - 1, Math.round(cy) + 1, sp); };
      egg(5.5, 5.5, 0x6cc05a); egg(12.5, 5.5, RO[1]); egg(9, 5, BL[1]);
      for (let x = 3; x <= 15; x++) if (hash(x, 9, 83) < 0.6) P.px(x, 8, hash(x, 2, 85) < 0.5 ? TR[1] : SD[1]);
    }
    P.kontur(); skug(P, 9, 11, 9, 1);
  } },
  // ---------- butiker ----------
  kiosk_snack: { w: 32, h: 46, fw: 2, fh: 2, draw(P) {
    kiosk(P, { wall: [TR[0], TR[1], TR[2], TR[3]], roof: TK, c1: RO[1], c2: VI[0], icon: 'fries', vend: 0, items: [RO[1], GU[1], VI[0]],
      counter(P) { P.rect(7, 31, 3, 3, RO[1]); P.rect(7, 30, 3, 1, GU[1]); P.px(8, 29, GU[0]); P.px(9, 31, RO[2]); P.rect(22, 31, 2, 3, RO[2]); P.px(22, 30, VI[0]); P.rect(25, 32, 2, 2, GU[1]); P.px(25, 31, GU[2]); },
      under(P) { P.rect(13, 38, 6, 4, PP[0]); P.rect(13, 38, 6, 1, PP[2]); P.px(15, 39, GU[1]); P.px(16, 39, GU[1]); P.px(15, 40, RO[1]); P.px(16, 40, RO[1]); P.px(14, 40, RO[1]); P.px(17, 40, RO[2]); } });
    P.kontur(); skug(P, 16, 44, 15, 2);
  } },
  kiosk_drink: { w: 32, h: 46, fw: 2, fh: 2, draw(P) {
    const LAVA = 0xff8a3c, ROCK = [0x8a7a78, 0x66585a, 0x483c42, 0x30282e];
    kiosk(P, { wall: [ST[2], ST[3], ST[4]], stone: 1, roof: ROCK, c1: 0xf08030, c2: GU[1], icon: 'drink', vend: 3, items: [0xf08030, RO[1], GU[1]],
      counter(P) { for (const x of [7, 10, 23]) { P.rect(x, 31, 2, 3, VI[0]); P.px(x + 1, 31, VI[2]); P.px(x, 32, LAVA); P.px(x + 1, 29, RO[1]); P.px(x + 1, 30, RO[1]); } },
      under(P) { for (const [x, y] of [[6, 38], [7, 39], [7, 40], [8, 41], [20, 37], [21, 38], [22, 39], [22, 40], [23, 41], [14, 40], [15, 41], [14, 39]]) P.px(x, y, (x + y) % 3 === 0 ? GU[1] : LAVA); },
      top(P) { for (const [x, n] of [[6, 2], [9, 4], [13, 2], [19, 3], [23, 5], [26, 2]]) { for (let k = 0; k < n; k++) P.px(x, 11 + k, k === n - 1 ? GU[1] : LAVA); P.px(x + 1, 11, LAVA); P.px(x - 1, 11, RO[1]); } } });
    P.rect(27, 38, 5, 6, TR[1]); P.rect(27, 38, 1, 6, TR[0]); P.rect(31, 38, 1, 6, TR[3]); P.rect(27, 39, 5, 1, ST[4]); P.rect(27, 42, 5, 1, ST[4]); P.rect(27, 37, 5, 1, TR[0]);
    P.kontur(); skug(P, 16, 44, 16, 2);
  } },
  kiosk_ice: { w: 32, h: 46, fw: 2, fh: 2, draw(P) {
    const SNO = [0xffffff, 0xe4f4fa, 0xb4dcee, 0x86b8d8];
    kiosk(P, { wall: [VI[0], VI[0], VI[1], BL[2]], roof: SNO, c1: BL[1], c2: VI[0], icon: 'ice', vend: 1, items: [0xff9cb8, VA[1], GU[1]],
      counter(P) { for (const [x, c] of [[7, 0xff9cb8], [10, 0xa8e4c0], [23, PP[1]]]) { P.px(x, 33, GU[2]); P.px(x + 1, 33, GU[3]); P.rect(x, 31, 2, 2, c); P.px(x, 31, mix(c, 0xffffff, 0.5)); } },
      under(P) { P.rect(3, 38, 26, 1, BL[1]); P.rect(3, 39, 26, 1, BL[2]); for (const x of [8, 16, 23]) { P.px(x, 40, VA[0]); P.px(x - 1, 41, VA[0]); P.px(x + 1, 41, VA[0]); P.px(x, 41, 0xffffff); } },
      top(P) { for (const [x, n] of [[3, 2], [7, 3], [12, 1], [17, 3], [21, 2], [26, 4], [29, 2]]) for (let k = 0; k < n; k++) P.px(x, 23 + k, k === 0 ? 0xffffff : VA[0]); P.rect(6, 10, 20, 1, 0xffffff); P.rect(8, 9, 5, 1, 0xffffff); P.rect(18, 9, 6, 1, SNO[1]); } });
    P.kontur(); skug(P, 16, 44, 15, 2);
  } },
  kiosk_gift: { w: 32, h: 46, fw: 2, fh: 2, draw(P) {
    const SCALE = [0xa8dc7c, 0x6cb85a, 0x4a9450, 0x347044];
    kiosk(P, { wall: [LI[0], LI[1], LI[2], LI[3]], roof: SCALE, c1: 0x67a63e, c2: PP[0], icon: 'dino', vend: 2, items: [0x6cc05a, RO[1], BL[1], GU[1]],
      counter(P) { art(P, 6, 29, ['..gg.', '..gkg', 'g.gg.', 'gggy.', '.g.g.'], { g: 0x6cc05a, k: 0x2e2024, y: GU[0] }); art(P, 22, 29, ['.rr..', '.rkr.', 'rrr.r', '.yrrr', '.r.r.'], { r: 0xe8804c, k: 0x2e2024, y: GU[0] }); },
      under(P) { P.rect(12, 38, 8, 5, PP[0]); P.rect(12, 38, 8, 1, PP[2]); art(P, 13, 39, ['..gg..', 'g.gg..', 'gggg..', '.g.g..'], { g: 0x6cc05a }); P.px(18, 39, RO[1]); P.px(18, 41, GU[1]); },
      top(P) { for (let x = 6; x <= 24; x += 4) { P.px(x, 10, GU[1]); P.px(x + 1, 10, GU[2]); P.px(x, 9, GU[0]); } } });
    P.linje(29, 12, 28, 18, VI[2]); ell(P, 28.5, 8, 2.6, 3.2, (nx, ny) => (nx + ny < -0.5 ? RO[0] : nx + ny > 0.6 ? RO[2] : RO[1])); P.px(28, 12, RO[2]);
    P.kontur(); skug(P, 16, 44, 15, 2);
  } },
  // Julmarknaden (vinterparken, rapportens del 26): rött trästånd med snö på taket, ljusslinga och en liten gran
  kiosk_xmas: { w: 32, h: 46, fw: 2, fh: 2, frames: 2, draw(P, f) {
    const SNO = [0xfff8ec, 0xeef0f2, 0xc8d2e0, 0x9aa8c0], VAGG = [0xd86a54, 0xb04a3e, 0x8c3434, 0x642630];
    kiosk(P, { wall: VAGG, roof: SNO, c1: RO[1], c2: VI[0], icon: 'cocoa', vend: 0, items: [RO[1], VI[0], 0x6cc05a],
      counter(P) { for (const [x, c] of [[7, RO[1]], [10, VI[0]], [22, 0x6cc05a]]) { P.rect(x, 31, 2, 3, c); P.px(x + 2, 32, mul(c, 0.8)); P.px(x, 31, JO[2]); P.px(x + 1, 31, JO[2]); P.px(x + (f ? 1 : 0), 29, VI[1]); P.px(x + (f ? 0 : 1), 28, VI[1]); } },
      under(P) { for (const x of [7, 14, 21]) { P.rect(x, 38, 4, 2, JO[1]); P.rect(x + 1, 40, 2, 1, JO[1]); P.px(x + 1, 38, JO[0]); P.px(x + 1, 39, VI[0]); P.px(x + 2, 39, VI[0]); } },
      top(P) {
        P.rect(4, 10, 24, 1, 0xfff8ec); P.rect(7, 9, 7, 1, 0xfff8ec); P.rect(17, 9, 6, 1, SNO[1]);
        const L = [GU[0], RO[0], 0x8fe07a, BL[0]];
        for (let i = 0; i < 10; i++) { const x = 2 + i * 3, on = (i + f) % 2 === 0; P.px(x, 24, on ? L[i % 4] : mul(L[i % 4], 0.7)); P.px(x + 1, 23, 0x3a4a3a); }
      } });
    // granen till höger, med stjärna
    const GRN = [0x67a63e, 0x4c8a36, 0x386c2e];
    for (let j = 0; j < 10; j++) { const hw = Math.min(3, 1 + (j % 4) * 0.8 + j * 0.12); for (let x = Math.round(29 - hw); x <= Math.round(29 + hw); x++) P.px(x, 33 + j, x < 29 - hw / 3 ? GRN[0] : x > 29 + hw / 3 ? GRN[2] : GRN[1]); }
    P.rect(28, 43, 2, 1, TR[3]); P.px(29, 32, GU[0]); P.px(29, 31, f ? GU[0] : GU[1]); P.px(28, 32, GU[1]); P.px(30, 32, GU[1]);
    P.px(28, 36, RO[1]); P.px(30, 39, BL[1]); P.px(27, 41, GU[1]); P.px(31, 41, RO[1]);
    P.kontur(); skug(P, 16, 44, 16, 2);
  } },
  // ---------- för gästerna ----------
  bin: { w: 10, h: 15, fw: 1, fh: 1, draw(P) {
    const B = [0x8fd47a, 0x5cac5a, 0x3f8448, 0x2c6038];
    P.rect(1, 4, 8, 10, B[1]); P.rect(1, 4, 2, 10, B[0]); P.rect(7, 4, 2, 10, B[2]); P.rect(1, 13, 8, 1, B[3]); P.rect(1, 7, 8, 1, B[2]); P.rect(1, 11, 8, 1, B[2]);
    P.rect(3, 5, 4, 1, DARK); P.px(4, 9, B[0]); P.px(5, 9, B[0]); P.px(4, 10, B[0]); P.px(3, 8, B[0]); P.px(6, 8, B[0]);
    P.rect(0, 3, 10, 1, ST[1]); P.rect(1, 2, 8, 1, ST[0]); P.rect(8, 3, 2, 1, ST[2]); P.rect(4, 1, 2, 1, ST[2]);
    P.kontur(); skug(P, 5, 13, 5, 1);
  } },
  bench: { w: 18, h: 14, fw: 1, fh: 1, draw(P) {
    const IRON = 0x4a4650;
    P.rect(2, 2, 1, 10, IRON); P.rect(15, 2, 1, 10, IRON); P.rect(2, 11, 2, 2, IRON); P.rect(14, 11, 2, 2, IRON);
    for (const y of [2, 5]) { P.rect(1, y, 16, 1, TR[0]); P.rect(1, y + 1, 16, 1, TR[2]); }
    P.rect(0, 8, 18, 1, PP[1]); P.rect(0, 9, 18, 1, TR[1]); P.rect(0, 10, 18, 1, TR[3]); P.px(6, 9, TR[2]); P.px(12, 9, TR[2]);
    P.px(0, 7, IRON); P.px(17, 7, IRON);
    P.kontur(); skug(P, 9, 12, 9, 1);
  } },
  // bänk med tak (regnskuren): samma bänk under ett litet tegeltak på två trästolpar, högt nog för gästernas huvuden
  bench_roof: { w: 20, h: 34, fw: 1, fh: 1, draw(P) {
    const IRON = 0x4a4650, ox = 1, oy = 20;
    for (const x of [1, 17]) { P.rect(x, 6, 2, 27, TR[1]); P.rect(x, 6, 1, 27, TR[0]); P.rect(x + 1, 6, 1, 27, TR[2]); P.px(x, 32, TR[3]); P.px(x + 1, 32, TR[3]); }
    P.rect(ox + 2, oy + 2, 1, 10, IRON); P.rect(ox + 15, oy + 2, 1, 10, IRON); P.rect(ox + 2, oy + 11, 2, 2, IRON); P.rect(ox + 14, oy + 11, 2, 2, IRON);
    for (const y of [2, 5]) { P.rect(ox + 1, oy + y, 16, 1, TR[0]); P.rect(ox + 1, oy + y + 1, 16, 1, TR[2]); }
    P.rect(ox, oy + 8, 18, 1, PP[1]); P.rect(ox, oy + 9, 18, 1, TR[1]); P.rect(ox, oy + 10, 18, 1, TR[3]); P.px(ox + 6, oy + 9, TR[2]); P.px(ox + 12, oy + 9, TR[2]);
    // taket: tegel med ljus kant uppe till vänster, mörk takfot och en skuggrand under
    P.rect(2, 0, 16, 1, TK[0]); P.rect(1, 1, 18, 1, TK[0]); P.rect(0, 2, 20, 3, TK[1]); P.rect(0, 2, 3, 3, TK[0]);
    for (let x = 2; x < 20; x += 4) { P.px(x, 3, TK[2]); P.px(x + 2, 4, TK[2]); }
    P.rect(0, 5, 20, 1, TK[3]); P.rect(1, 6, 18, 1, TR[3]);
    P.kontur(); skug(P, 10, 32, 10, 1);
  } },
  toilet: { w: 32, h: 40, fw: 2, fh: 2, draw(P) {
    P.rect(22, 3, 3, 6, ST[1]); P.rect(22, 3, 1, 6, ST[0]); P.rect(21, 2, 5, 1, ST[2]);
    P.rect(3, 18, 26, 20, VI[0]); P.rect(28, 18, 1, 20, VI[2]); P.rect(3, 18, 26, 2, VI[2]);
    for (let i = 0; i < 9; i++) P.px(4 + ((hash(i, 1, 9) * 23) | 0), 21 + ((hash(i, 2, 9) * 13) | 0), VI[1]);
    stoneWall(P, 3, 35, 26, 3, [ST[0], ST[1], ST[2]], 4); P.rect(3, 37, 26, 1, ST[3]);
    roofTrap(P, 6, 13, 7, 24, 1, 30, SF);
    P.rect(7, 5, 18, 1, SF[3]); P.rect(7, 5, 10, 1, SF[1]);
    const dorr = (x, r, dam) => {
      P.rect(x - 1, 21, 11, 17, VI[2]); P.rect(x, 22, 9, 16, r[1]); P.rect(x, 22, 9, 1, r[2]); P.rect(x, 22, 1, 16, r[0]); P.rect(x + 8, 22, 1, 16, r[2]); P.rect(x + 1, 32, 7, 1, r[2]); P.px(x + 7, 30, GU[1]);
      P.rect(x + 3, 24, 3, 2, VI[0]);
      if (dam) { P.rect(x + 3, 27, 3, 1, VI[0]); P.rect(x + 2, 28, 5, 2, VI[0]); } else P.rect(x + 3, 27, 3, 3, VI[0]);
      P.px(x + 3, 30, VI[0]); P.px(x + 5, 30, VI[0]);
    };
    dorr(5, BL, false); dorr(18, RO, true);
    P.rect(15, 23, 2, 3, IRONC); P.px(15, 22, GU[0]); P.px(16, 22, GU[1]);
    P.kontur(); skug(P, 16, 38, 15, 2);
  } },
  lamp: { w: 10, h: 28, fw: 1, fh: 1, draw(P) {
    P.rect(4, 9, 2, 16, 0x6a7480); P.rect(5, 9, 1, 16, 0x3c4450); P.rect(3, 24, 4, 2, 0x4a5460); P.rect(3, 25, 4, 1, 0x3c4450); P.rect(3, 12, 4, 1, 0x4a5460);
    P.rect(2, 3, 6, 5, GU[1]); P.rect(2, 3, 3, 4, GU[0]); P.px(3, 4, 0xfffbe0); P.rect(7, 3, 1, 5, GU[2]); P.rect(2, 8, 6, 1, 0x3c4450);
    P.rect(1, 2, 8, 1, 0x4a5460); P.rect(2, 1, 6, 1, 0x6a7480); P.rect(4, 0, 2, 1, 0x4a5460); P.px(2, 5, 0x3c4450); P.px(7, 5, 0x3c4450);
    P.kontur(); skug(P, 5, 26, 4, 1);
  } },
  // läktaren vid lagunen (rapport 2, r2s5): tre bänkrader i trä som stiger bakåt på en stenfot, ett blåvitt randigt
  // tak på fyra stolpar och en röd vimpel som fladdrar
  stand: { w: 48, h: 46, fw: 3, fh: 2, frames: 2, draw(P, f) {
    for (const x of [2, 44]) { P.rect(x, 9, 2, 35, TR[1]); P.rect(x, 9, 1, 35, TR[0]); P.rect(x + 1, 9, 1, 35, TR[2]); }
    stoneWall(P, 3, 40, 42, 4, [ST[0], ST[1], ST[2]], 6); P.rect(3, 43, 42, 1, ST[3]);
    for (let i = 0; i < 3; i++) {
      const y = 16 + i * 8, x0 = 6 - i, x1 = 42 + i;   // bakersta raden högst upp och smalast
      plankV(P, x0, y + 3, x1 - x0, 5, [TR[1], TR[2], TR[3]], 6, i * 2);
      P.rect(x0 - 1, y, x1 - x0 + 2, 1, TR[0]); P.rect(x0 - 1, y + 1, x1 - x0 + 2, 1, TR[1]); P.rect(x0 - 1, y + 2, x1 - x0 + 2, 1, TR[3]);
      P.px(x0 - 1, y, mix(TR[0], 0xffffff, 0.3)); P.px(x1, y + 1, TR[2]);
      // sittplatser: små färgade stolar med rygg, blå, röda och gula om vartannat
      const SE = [BL, RO, GU];
      for (let x = x0 + 1, n = 0; x + 3 <= x1; x += 5, n++) { const c = SE[(n + i) % 3]; P.rect(x, y - 3, 3, 3, c[1]); P.px(x, y - 3, c[0]); P.rect(x, y - 1, 3, 1, c[2]); }
    }
    awning(P, 0, 3, 48, 7, BL[1], VI[0]);
    P.rect(1, 2, 46, 1, mix(BL[0], 0xffffff, 0.3)); P.rect(0, 3, 1, 4, BL[0]);
    // vimpeln mitt på taket
    P.rect(23, 0, 1, 3, TR[3]); P.rect(24, 0, 1, 3, TR[2]);
    if (f) { P.rect(25, 0, 4, 1, RO[1]); P.rect(25, 1, 3, 1, RO[2]); P.px(29, 1, RO[1]); } else { P.rect(25, 0, 3, 1, RO[1]); P.rect(25, 1, 4, 1, RO[2]); P.px(28, 2, RO[2]); }
    P.kontur(); skug(P, 24, 44, 23, 2);
  } },
  fountain: { w: 32, h: 36, fw: 2, fh: 2, frames: 4, draw(P, f) {
    ell(P, 16, 28, 15, 6.5, (nx, ny, x, y) => (ny > 0.55 ? ST[3] : (x + ((y >> 1) & 1) * 3) % 6 === 0 || y % 3 === 0 ? ST[3] : nx < -0.4 ? ST[1] : ST[2]));
    ell(P, 16, 24.5, 15, 6.5, (nx, ny) => (nx * 0.5 + ny * 0.7 < -0.25 ? mix(ST[0], 0xffffff, 0.3) : ST[0]));
    ell(P, 16, 24.5, 12.6, 4.8, (nx, ny, x, y) => (ny < -0.45 ? VA[3] : (x + y * 3 + f * 2) % 9 === 0 ? VA[0] : (x + y * 2 + f) % 5 === 0 ? VA[1] : VA[2]));
    P.rect(14, 13, 4, 12, ST[1]); P.rect(14, 13, 1, 12, ST[0]); P.rect(17, 13, 1, 12, ST[3]); P.rect(13, 23, 6, 2, ST[1]); P.rect(13, 24, 6, 1, ST[3]); P.px(13, 23, ST[0]);
    ell(P, 16, 14.5, 6.5, 2.4, ST[3]); ell(P, 16, 13, 7, 2.4, (nx, ny) => (nx < -0.3 ? mix(ST[0], 0xffffff, 0.3) : ST[0])); ell(P, 16, 12.8, 5.2, 1.3, VA[1]);
    ell(P, 16, 8.5, 2.4, 3.4, (nx, ny) => (nx * 0.5 + ny * 0.6 > 0.3 ? PP[2] : nx + ny < -0.6 ? 0xffffff : PP[0])); P.px(15, 8, 0x6cc05a); P.px(17, 10, 0x6cc05a); P.px(16, 6, 0x6cc05a);
    for (const sx of [-1, 1]) for (const k of [0.34, 0.62]) for (let y = 12; y <= 24; y++) {
      const x = Math.round(16 + sx * (5.5 + (y - 12) * k)); if ((y + f + (k > 0.5 ? 2 : 0)) % 4 < 2) P.px(x, y, (y + f) % 4 === 0 ? 0xffffff : VA[0]);
    }
    for (const x of [6, 10, 22, 26]) { if (f & 1) { P.px(x - 1, 24, 0xffffff); P.px(x + 1, 24, VA[0]); } else P.px(x, 23, 0xffffff); }
    P.px(16, 4 - (f & 1), VA[0]); P.px(15, 5, f & 2 ? VA[0] : 0xffffff); P.px(17, 5, f & 2 ? 0xffffff : VA[0]);
    P.kontur(); skug(P, 16, 33, 16, 2);
  } },
  statue: { w: 32, h: 44, fw: 2, fh: 2, draw(P) {
    stoneWall(P, 6, 32, 20, 9, [ST[0], ST[1], ST[2]], 8); P.rect(6, 32, 1, 9, ST[0]); P.rect(25, 32, 1, 9, ST[3]);
    P.rect(4, 30, 24, 1, mix(ST[0], 0xffffff, 0.3)); P.rect(4, 31, 24, 1, ST[2]); P.rect(4, 40, 24, 1, ST[1]); P.rect(4, 41, 24, 1, ST[3]); P.px(27, 30, ST[1]);
    P.rect(12, 34, 8, 4, GU[2]); P.rect(13, 35, 6, 2, GU[1]); P.px(13, 35, GU[0]); P.px(14, 35, GU[0]); P.rect(12, 37, 8, 1, GU[3]);
    stamp(P, 24, 22, 4, 8, trexStaty);
    P.px(7, 30, GR[2]); P.px(8, 30, GR[1]); P.px(6, 33, GR[3]); P.px(24, 40, GR[2]);
    P.kontur(); skug(P, 16, 42, 14, 2);
  } },
  // guldstatyns sockel: sten med guldkant och skylt; bysten av arten ritas ovanpå i render.js (på rad 7–30)
  statue_gold: { w: 32, h: 44, fw: 2, fh: 2, frames: 4, draw(P, f) {
    stoneWall(P, 6, 32, 20, 9, [ST[0], ST[1], ST[2]], 8); P.rect(6, 32, 1, 9, ST[0]); P.rect(25, 32, 1, 9, ST[3]);
    P.rect(4, 30, 24, 1, GU[0]); P.rect(4, 31, 24, 1, GU[2]); P.rect(4, 40, 24, 1, GU[2]); P.rect(4, 41, 24, 1, GU[3]); P.px(27, 30, GU[1]);
    P.rect(11, 34, 10, 4, GU[2]); P.rect(12, 35, 8, 2, GU[1]); P.px(12, 35, GU[0]); P.px(13, 35, GU[0]); P.rect(11, 37, 10, 1, GU[3]);
    for (const [x, y, k] of [[3, 12, 0], [28, 18, 1], [5, 24, 2], [27, 6, 3]]) if (f === k) { P.px(x, y, 0xfff8ec); P.px(x - 1, y, GU[0]); P.px(x + 1, y, GU[0]); P.px(x, y - 1, GU[0]); P.px(x, y + 1, GU[0]); }
    P.px(7, 30, GR[2]); P.px(8, 30, GR[1]); P.px(24, 40, GR[2]);
    P.kontur(); skug(P, 16, 42, 14, 2);
  } },
  // safaristationen (rapportens del 31): halmtäckt biljettkur på en trädäck, skylt med jeep och randig bom
  safari: { w: 48, h: 40, fw: 3, fh: 2, frames: 2, draw(P, f) {
    // däcket
    P.rect(1, 31, 46, 6, TR[1]); P.rect(1, 31, 46, 1, TR[0]); P.rect(1, 36, 46, 1, TR[3]);
    for (let x = 4; x < 46; x += 7) P.rect(x, 32, 1, 4, TR[2]);
    // kuren
    P.rect(4, 16, 20, 15, TR[1]); P.rect(4, 16, 1, 15, TR[0]); P.rect(23, 16, 1, 15, TR[3]);
    for (let y = 19; y < 31; y += 4) P.rect(5, y, 18, 1, TR[2]);
    P.rect(8, 19, 12, 7, DARK); P.rect(8, 26, 12, 2, TR[0]); P.rect(8, 28, 12, 1, TR[3]);   // biljettluckan med disk
    P.px(11, 23, PAL.hud[0][0]); P.px(12, 23, PAL.hud[0][0]); P.rect(10, 21, 4, 2, SD[1]); P.rect(9, 22, 6, 1, SD[2]);   // biljettförsäljaren i safarihatt
    P.rect(10, 24, 4, 2, GR[3]);
    // halmtaket
    for (let y = 7; y <= 17; y++) { const hw = Math.round((y - 7) * 1.35) + 2; for (let x = 14 - hw; x <= 14 + hw; x++) { if (x < 0 || x > 28) continue; P.px(x, y, y === 17 ? SD[3] : (x + y * 2) % 5 === 0 ? SD[2] : x < 14 - hw / 3 ? SD[0] : SD[1]); } }
    for (let x = 1; x <= 27; x += 3) P.px(x, 18, SD[2]);
    // skylten med en liten jeep
    P.rect(30, 12, 1, 19, TR[3]); P.rect(36, 12, 1, 19, TR[3]);
    P.rect(28, 8, 11, 7, GU[1]); P.rect(28, 8, 11, 1, GU[0]); P.rect(28, 14, 11, 1, GU[3]);
    P.rect(30, 10, 7, 2, GR[3]); P.rect(32, 9, 3, 1, SD[3]); P.px(31, 12, JO[4]); P.px(35, 12, JO[4]);
    // bommen, rött och vitt, gungar lite
    P.rect(42, 22, 3, 9, ST[2]); P.rect(42, 22, 1, 9, ST[1]);
    for (let x = 30; x < 44; x++) { const y = 23 - (f && x < 36 ? 1 : 0); P.px(x, y, ((x >> 1) & 1) ? RO[1] : VI[0]); P.px(x, y + 1, ((x >> 1) & 1) ? RO[2] : VI[1]); }
    P.kontur(); skug(P, 24, 37, 23, 2);
  } },
  // ---------- parkens kärna ----------
  gate: { w: 48, h: 50, fw: 3, fh: 2, frames: 2, draw(P, f) {
    const SR = [ST[0], ST[1], ST[2]];
    // flaggor bakom valvet
    for (const [x, c, c2] of [[8, RO[1], RO[2]], [39, GU[1], GU[2]]]) {
      P.rect(x, 3, 1, 12, TR[3]); P.px(x, 2, GU[1]);
      for (let j = 0; j < 5; j++) for (let i = 0; i < 6 - j; i++) P.px(x + 1 + i, 4 + j + ((i + f) & 2 ? 1 : 0) - (i > 3 && f ? 1 : 0), j > 2 ? c2 : c);
    }
    // valvet
    for (let y = 7; y <= 24; y++) for (let x = 2; x <= 45; x++) {
      const dx = x - 23.5, dy = y - 25, o = (dx / 21) ** 2 + (dy / 17) ** 2, i = (dx / 10.5) ** 2 + (dy / 9.5) ** 2;
      if (o > 1 || i <= 1) continue;
      const a = Math.atan2(-dy, dx), seg = Math.floor((a / Math.PI) * 9), fr = (a / Math.PI) * 9 - seg, hb = hash(seg, 3, 17);
      let c = hb < 0.3 ? mix(ST[1], ST[2], 0.4) : hb > 0.75 ? mix(ST[1], ST[0], 0.5) : ST[1];
      if (fr < 0.12) c = ST[2]; if (o > 0.86 && dx < 6) c = ST[0]; if (i < 1.22) c = ST[3]; if (o > 0.9 && dx >= 6) c = ST[2];
      P.px(x, y, c);
    }
    // pelare
    for (const x0 of [2, 35]) {
      stoneWall(P, x0, 26, 11, 21, SR, x0 + 1); P.rect(x0, 26, 1, 21, ST[0]); P.rect(x0 + 10, 26, 1, 21, ST[3]);
      P.rect(x0 - 1, 23, 13, 1, mix(ST[0], 0xffffff, 0.3)); P.rect(x0 - 1, 24, 13, 1, ST[0]); P.rect(x0 - 1, 25, 13, 1, ST[3]);
      P.rect(x0 - 1, 45, 13, 1, ST[1]); P.rect(x0 - 1, 46, 13, 2, ST[2]); P.rect(x0 - 1, 47, 13, 1, ST[3]);
      // fossil i pelaren: en spiral (ammonit)
      const cx = x0 + 5, cy = 34;
      ell(P, cx, cy, 3.4, 3.4, PP[1]); ell(P, cx + 0.3, cy + 0.3, 2.2, 2.2, PP[3]); ell(P, cx, cy, 1.3, 1.3, PP[0]); P.px(cx - 3, cy, VI[0]); P.px(cx - 2, cy - 2, VI[0]); P.px(cx, cy - 3, VI[0]); P.px(cx + 3, cy + 2, PP[3]); P.px(cx, cy, PP[3]);
    }
    // uppslagna grindblad innanför pelarna
    P.rect(13, 28, 2, 19, TR[2]); P.rect(13, 28, 1, 19, TR[1]); P.rect(13, 32, 2, 1, ST[4]); P.rect(13, 42, 2, 1, ST[4]);
    P.rect(33, 28, 2, 19, TR[2]); P.rect(34, 28, 1, 19, TR[3]); P.rect(33, 32, 2, 1, ST[4]); P.rect(33, 42, 2, 1, ST[4]);
    // ormbunkar vid foten
    for (const [x, s] of [[0, 1], [47, -1]]) { P.px(x, 46, GR[1]); P.px(x + s, 45, GR[2]); P.px(x, 44, GR[0]); P.px(x + s, 47, GR[3]); P.px(x, 47, GR[3]); }
    stamp(P, 24, 18, 12, 0, skalle);
    P.kontur(); skug(P, 7, 48, 8, 2); skug(P, 40, 48, 8, 2);
  } },
  hatchery: { w: 48, h: 50, fw: 3, fh: 2, frames: 4, draw(P, f) {
    const glow = [0.3, 0.5, 0.7, 0.5][f & 3];
    // glaskupolen
    const inDome = (x, y) => ((x - 23.5) / 20.5) ** 2 + ((y - 28) / 21.5) ** 2;
    for (let y = 6; y <= 27; y++) for (let x = 3; x <= 44; x++) {
      const d = inDome(x, y); if (d > 1) continue;
      const nx = (x - 23.5) / 20.5, ny = (y - 28) / 21.5, s = nx * 0.55 + ny * 0.45;
      P.px(x, y, s < -0.62 ? 0xe8f8fa : s < -0.3 ? 0xd0f0f4 : s < 0.15 ? 0xb8e4ee : 0x9cd2e4);
    }
    // inne i kupolen: halm, ägg och värmelampa
    for (let x = 9; x <= 38; x++) { const t = hash(x, 5, 41); P.px(x, 27, t < 0.5 ? GU[2] : SD[2]); if (inDome(x, 26) < 0.9) P.px(x, 26, t < 0.3 ? GU[1] : t < 0.7 ? SD[1] : GU[2]); if (t < 0.3 && inDome(x, 25) < 0.9) P.px(x, 25, GU[1]); }
    for (let y = 13; y <= 26; y++) for (let x = 14; x <= 33; x++) { const d = Math.hypot((x - 23.5) / 9.5, (y - 19) / 7.5); if (d < 1) P.px(x, y, d < 0.55 ? 0xffd070 : 0xffb868, d < 0.55 ? glow : glow * 0.55); }
    const egg = (cx, cy, rx, ry, base, sp) => { ell(P, cx, cy, rx, ry, (nx, ny) => (nx * 0.5 + ny * 0.6 > 0.35 ? mul(base, 0.8) : nx + ny < -0.7 ? 0xffffff : base)); for (const [dx, dy] of sp) P.px(Math.round(cx + dx), Math.round(cy + dy), sp.c); };
    const sp1 = [[-1, -2], [1, 0], [-2, 2], [1, 3], [0, -4]]; sp1.c = 0x6cc05a; egg(23.5, 20.5, 4, 5.4, PP[0], sp1);
    const sp2 = [[0, -1], [-1, 1]]; sp2.c = BL[1]; egg(14.5, 23, 2.2, 3, 0xd8ecff, sp2);
    const sp3 = [[0, 0], [1, -2]]; sp3.c = RO[1]; egg(32.5, 23, 2.2, 3, 0xffe0d0, sp3);
    P.rect(23, 7, 1, 4, ST[3]); P.rect(21, 11, 6, 1, RO[2]); P.rect(20, 12, 8, 1, RO[1]); P.rect(20, 12, 3, 1, RO[0]); P.rect(22, 13, 4, 1, f & 1 ? 0xfffbe0 : GU[0]); P.px(21, 13, GU[1]); P.px(26, 13, GU[1]);
    // kupolens ram
    for (let y = 6; y <= 27; y++) {
      const ny = (y - 28) / 21.5, hw = 20.5 * Math.sqrt(Math.max(0, 1 - ny * ny));
      for (const k of [-1, -0.5, 0.5, 1]) { const x = Math.round(23.5 + k * hw - (k === 1 ? 0.5 : k === -1 ? -0.5 : 0)); P.px(x, y, k > 0 ? VI[1] : VI[0]); }
      P.px(23, y > 11 ? -1 : y, VI[0]);
    }
    for (let x = 3; x <= 44; x++) { if (inDome(x, 17) <= 1) P.px(x, 17, x > 30 ? VI[1] : VI[0]); if (inDome(x, 6) <= 1 || inDome(x, 7) <= 1 && inDome(x, 6) > 1) P.px(x, inDome(x, 6) <= 1 ? 6 : 7, VI[0]); }
    for (let k = 0; k < 7; k++) { P.px(8 + k, 20 - k, 0xffffff); P.px(9 + k, 20 - k, 0xf4fcfc); if (k < 4) P.px(13 + k, 23 - k, 0xf4fcfc); }
    // takbalk
    P.rect(1, 27, 46, 1, TR[0]); P.rect(1, 28, 46, 2, TR[1]); P.rect(1, 30, 46, 1, TR[3]); for (let x = 5; x < 46; x += 6) P.rect(x, 28, 1, 2, TR[2]); P.rect(46, 27, 1, 4, TR[3]);
    // vägg
    P.rect(3, 31, 42, 14, VI[0]); P.rect(3, 31, 42, 1, VI[2]); P.rect(3, 32, 42, 1, VI[1]);
    for (let i = 0; i < 12; i++) P.px(6 + ((hash(i, 1, 51) * 36) | 0), 34 + ((hash(i, 2, 51) * 9) | 0), VI[1]);
    stoneWall(P, 3, 44, 42, 4, [ST[0], ST[1], ST[2]], 6); P.rect(3, 47, 42, 1, ST[3]);
    for (const x of [3, 43]) { P.rect(x, 31, 2, 13, TR[2]); P.rect(x, 31, 1, 13, TR[1]); }
    P.rect(44, 31, 1, 17, TR[3]);
    // dörr med rund topp
    P.rect(19, 35, 10, 13, TR[3]); P.rect(20, 34, 8, 1, TR[3]); plankV(P, 20, 36, 8, 12, [TR[0], TR[1], TR[2]], 4, 0); P.rect(21, 35, 6, 1, TR[1]);
    ell(P, 23.5, 39.5, 1.6, 2.1, (nx, ny) => (nx + ny < -0.4 ? 0xffffff : PP[0])); P.px(24, 40, 0x6cc05a); P.px(26, 43, GU[1]); P.px(26, 44, GU[2]);
    // fönster med ägg under värmelampor
    for (const [x, c] of [[7, 0x6cc05a], [32, 0xe8804c]]) {
      P.rect(x - 1, 34, 11, 9, TR[2]); P.rect(x, 35, 9, 7, 0x6a4030); P.rect(x - 1, 43, 11, 1, TR[0]); P.rect(x - 1, 34, 11, 1, TR[1]);
      P.rect(x, 35, 9, 7, 0xffb868, glow * 0.8); P.px(x + 2, 35, GU[0]); P.px(x + 6, 35, GU[0]); P.px(x + 2, 36, 0xffd070, glow + 0.2); P.px(x + 6, 36, 0xffd070, glow + 0.2);
      for (const ex of [x + 2, x + 6]) { ell(P, ex, 39.5, 1.5, 2, (nx, ny) => (nx > 0.3 ? PP[2] : PP[0])); P.px(ex, 40, c); P.px(ex - 1, 39, 0xffffff); }
      P.rect(x, 41, 9, 1, GU[2]); P.rect(x + 4, 35, 1, 7, TR[2]);
    }
    // växter vid foten
    for (const [x, s] of [[1, 1], [46, -1]]) { P.px(x, 47, GR[3]); P.px(x, 46, GR[1]); P.px(x + s, 45, GR[0]); P.px(x + s, 47, GR[2]); P.px(x + s * 2, 46, GR[2]); P.px(x + s * 2, 47, GR[3]); }
    P.kontur(); skug(P, 24, 48, 23, 2);
  } },
  lab: { w: 48, h: 52, fw: 3, fh: 2, frames: 4, draw(P, f) {
    const GLAS = 0x34506a;
    // antenn med blinkande ljus
    P.rect(9, 5, 1, 15, ST[3]); P.rect(7, 9, 5, 1, ST[3]); P.rect(8, 12, 3, 1, ST[3]);
    if (f & 1) { P.px(9, 4, RO[0]); P.px(9, 3, RO[1]); P.px(8, 4, RO[1], 0.6); P.px(10, 4, RO[1], 0.6); } else P.px(9, 4, RO[3]);
    // ventil
    P.rect(15, 15, 8, 5, ST[1]); P.rect(15, 15, 8, 1, ST[0]); P.rect(22, 15, 1, 5, ST[3]); P.rect(16, 17, 6, 1, ST[3]); P.rect(16, 19, 6, 1, ST[3]);
    // glastank med grön vätska
    P.rect(26, 10, 5, 10, 0xc8f0d0); P.rect(26, 13, 5, 7, 0x8ce86a); P.rect(30, 10, 1, 10, 0x5cc050); P.rect(26, 10, 1, 10, 0xe8fbe8); P.rect(25, 9, 7, 1, ST[2]); P.rect(25, 19, 7, 1, ST[3]);
    P.px(28, 17 - (f & 3), 0xe8fbe8); P.px(29, 15 + ((f + 1) & 1), 0xc8f0d0); P.px(27, 14 + ((f + 2) & 3) % 3, 0xe8fbe8);
    // parabol
    P.rect(38, 13, 2, 7, ST[3]); P.rect(36, 18, 6, 2, ST[2]); P.rect(36, 18, 6, 1, ST[1]);
    stamp(P, 18, 16, 29, 0, (Q) => {
      ell(Q, 9, 8, 7.5, 6, (nx, ny) => (nx + ny > 0.75 ? ST[2] : VI[1]));
      ell(Q, 8, 7, 6, 4.6, (nx, ny) => (nx * 0.6 + ny * 0.7 < -0.25 ? ST[1] : nx * 0.6 + ny * 0.7 < 0.3 ? VI[1] : VI[0]));
      Q.linje(8, 8, 3, 3, ST[3]); Q.linje(11, 9, 3, 3, ST[3]); Q.rect(2, 2, 2, 2, RO[1]); Q.px(2, 2, RO[0]);
    });
    // tak
    P.rect(1, 20, 46, 1, SF[0]); P.rect(1, 21, 46, 2, SF[1]); P.rect(1, 23, 46, 1, SF[3]); P.rect(46, 20, 1, 4, SF[3]); P.rect(1, 20, 1, 3, SF[0]);
    // vägg i vita plattor med blå rand
    P.rect(3, 24, 42, 26, VI[0]); for (let x = 9; x < 44; x += 7) P.rect(x, 26, 1, 20, VI[1]); P.rect(44, 24, 1, 26, VI[2]); P.rect(3, 24, 42, 2, VI[2]);
    P.rect(3, 27, 42, 1, BL[1]); P.rect(3, 28, 42, 1, BL[2]);
    P.rect(3, 46, 42, 1, SF[1]); P.rect(3, 47, 42, 3, SF[2]); P.rect(3, 49, 42, 1, SF[3]);
    // stort fönster med kolvar
    P.rect(5, 30, 23, 14, SF[2]); P.rect(6, 31, 21, 12, GLAS); P.rect(6, 31, 21, 1, mul(GLAS, 0.75)); P.rect(5, 44, 23, 1, VI[2]); P.rect(5, 30, 23, 1, SF[1]);
    P.rect(6, 40, 21, 1, ST[0]); P.rect(6, 41, 21, 2, ST[2]); P.px(10, 42, ST[3]); P.px(18, 42, ST[3]); P.px(23, 42, ST[3]);
    art(P, 8, 34, ['..w..', '..w..', '.wgw.', '.gGg.', 'gGggg', 'ggggd'], { w: 0xe8fbf8, g: 0x8ce86a, G: 0xd0ffb0, d: 0x5cc050 });
    art(P, 15, 34, ['.ww.', '.ww.', 'pPpp', 'pppp', 'pppq', '.pq.'], { w: 0xe8fbf8, p: LI[1], P: LI[0], q: LI[2] });
    for (const [x, c] of [[21, GU[1]], [23, RO[1]], [25, VA[1]]]) { P.rect(x, 35, 1, 2, 0xe8fbf8); P.rect(x, 37, 1, 3, c); }
    P.rect(20, 38, 7, 1, TR[1]);
    P.px(10, 33 - (f & 1), 0xd0ffb0); P.px(11, 32 + ((f >> 1) & 1), 0x8ce86a); P.px(16, 33 - ((f + 1) & 1), LI[0]); P.px(17, 32 + (f & 1), LI[1]);
    for (let k = 0; k < 5; k++) { P.px(7 + k, 37 - k, 0x8cb0c8, 0.6); P.px(8 + k, 37 - k, 0x8cb0c8, 0.35); }
    // ståldörr
    P.rect(31, 31, 11, 19, SF[3]); P.rect(32, 32, 9, 18, SF[1]); P.rect(32, 32, 9, 1, SF[0]); P.rect(32, 32, 1, 18, SF[0]); P.rect(36, 32, 1, 18, SF[2]);
    P.rect(33, 34, 3, 4, VA[1]); P.rect(37, 34, 3, 4, VA[1]); P.px(33, 34, VA[0]); P.px(37, 34, VA[0]); P.px(34, 35, VA[0]);
    for (let y = 44; y <= 46; y++) for (let x = 32; x <= 40; x++) P.px(x, y, hazard(x, y));
    P.rect(43, 36, 2, 4, ST[3]); P.px(43, 37, f & 2 ? 0x8ce86a : RO[1]); P.px(44, 37, ST[2]); P.px(43, 38, ST[1]);
    // buske
    krona(P, [[2.5, 47, 2.5], [5, 46, 2.5]], LOV, 33);
    P.kontur(); skug(P, 24, 50, 23, 2);
  } },
  staff_hut: { w: 32, h: 40, fw: 2, fh: 2, draw(P) {
    const TAKG = [0xb4dc74, 0x7cb850, 0x548f42, 0x346434], DG = [0x8fd47a, 0x5cac5a, 0x3f8448, 0x2c6038];
    P.rect(21, 2, 4, 8, ST[1]); P.rect(21, 2, 1, 8, ST[0]); P.rect(24, 2, 1, 8, ST[3]); P.rect(20, 1, 6, 1, ST[0]); P.rect(20, 2, 6, 1, ST[2]);
    plankH(P, 4, 20, 24, 18, [TR[0], TR[1], TR[2]], 3); P.rect(4, 20, 24, 2, TR[3]); P.rect(27, 20, 1, 18, TR[3]);
    for (let y = 21; y < 38; y += 3) { P.rect(3, y, 2, 2, TR[1]); P.px(3, y, TR[0]); P.px(4, y + 1, TR[3]); P.rect(27, y, 2, 2, TR[2]); P.px(28, y + 1, TR[4]); }
    P.rect(3, 37, 26, 1, TR[4]);
    roofTrap(P, 7, 14, 8, 23, 1, 30, TAKG); P.rect(8, 6, 16, 1, TR[1]); P.rect(8, 6, 6, 1, TR[0]);
    door(P, 12, 25, 8, 13, DG); P.rect(14, 27, 4, 3, VA[1]); P.px(14, 27, VA[0]);
    windowBox(P, 5, 25, 6, 6, true); windowBox(P, 21, 25, 6, 6, false);
    P.rect(5, 31, 6, 2, TR[2]); P.px(6, 30, RO[1]); P.px(8, 30, GU[1]); P.px(9, 30, RO[0]); P.px(7, 31, GR[2]);
    P.rect(13, 22, 6, 2, PP[0]); P.px(15, 22, DG[1]); P.px(16, 22, DG[1]); P.px(14, 23, DG[2]); P.px(15, 23, DG[1]); P.px(16, 23, DG[1]); P.px(17, 23, DG[2]);
    // kvast och hink
    P.linje(29, 24, 30, 35, TR[0]); P.rect(29, 35, 3, 3, GU[2]); P.rect(29, 35, 3, 1, RO[2]); P.px(31, 37, GU[3]);
    P.rect(0, 34, 4, 4, STAL[1]); P.rect(0, 34, 1, 4, STAL[0]); P.rect(3, 34, 1, 4, STAL[3]); P.rect(0, 33, 4, 1, STAL[0]); P.px(1, 32, STAL[2]); P.px(2, 32, STAL[2]);
    P.kontur(); skug(P, 16, 38, 16, 2);
  } },
};
const IRONC = 0x4a4650;

// Vinterpyntet på entrén (vinterparken): snö på valvet och pelarna och en tomteluva på skallen. Ritas ovanpå entrén,
// bilden är 48×60 och ligger 10 bildpunkter högre än entrén (luvans spets sticker upp ovanför).
export function vinterEntre() {
  return cached('o:gate:vinter', () => {
    const P = Pix(48, 60), O = 10, SN = [0xfff8ec, 0xe6eaf0, 0xc8d2e0];
    for (let x = 3; x <= 44; x++) { const dx = x - 23.5, q = 1 - (dx / 21) ** 2; if (q <= 0) continue; const yt = Math.ceil(25 - 17 * Math.sqrt(q));
      const tj = hash(x, 2, 61) < 0.35 ? 1 : 0; for (let k = -1 - tj; k <= 0; k++) P.px(x, yt + k + O, k === -1 - tj ? SN[0] : SN[1]); if (hash(x, 5, 63) < 0.12) P.px(x, yt + 1 + O, SN[2]); }
    for (const x0 of [2, 35]) { P.rect(x0 - 1, 21 + O, 13, 1, SN[0]); P.rect(x0 - 1, 22 + O, 13, 1, SN[1]); P.px(x0 + 2, 20 + O, SN[0]); P.rect(x0 + 5, 20 + O, 3, 1, SN[0]); }
    P.kontur();
    stamp(P, 15, 11, 16, O - 7, (Q) => art(Q, 0, 0, [
      '...........WW..',
      '..........WWVB.',
      '........RRm.B..',
      '......rRRRm....',
      '.....rRRRRRm...',
      '....rRRRRRRm...',
      '...rRRRRRRRRm..',
      '..rRRRRRRRRRm..',
      '.WWWWWWWWWWWWB.',
      '.VWWWVWWWWVWVB.',
      '..BBBBBBBBBBB..',
    ], { r: RO[0], R: RO[1], m: RO[2], W: VI[0], V: VI[1], B: VI[2] }));
    return P.canvas(); });
}

export const OBJ_META = Object.fromEntries(Object.entries(OBJ).map(([k, o]) => [k, { w: o.w, h: o.h, fw: o.fw, fh: o.fh, frames: o.frames || 1 }]));

export function objCanvas(key, { frame = 0 } = {}) {
  const o = OBJ[key] || OBJ.rock_small, f = (((frame | 0) % (o.frames || 1)) + (o.frames || 1)) % (o.frames || 1);
  return cached('o:' + (OBJ[key] ? key : 'rock_small') + ':' + f, () => { const P = Pix(o.w, o.h); o.draw(P, f); return P.canvas(); });
}

// =====================================================================================================
// MÄNNISKOR  (12×24, fötterna på rad 22, kroppens mitt mellan kolumn 5 och 6)
// =====================================================================================================
export const PERSON = { w: 12, h: 24, footY: 22, anims: { idle: 4, walk: 4, sit: 1, eat: 4, cheer: 4 } };
const EYE = 0x2e2024;
const HAIRS = [0x3a2a22, 0x6c4028, 0xa86a3a, 0xe8b84a, 0xc8503e, 0x1e1a1e, 0xf2c868, 0x8c5a3c];
const GREY = [0xb0a898, 0xe8e0d0];
const SHIRTS = [RO[1], BL[1], GU[1], 0x67a63e, LI[1], VI[0], 0xe8804c, 0x3eb0b0, 0xf08cb0, SF[1], 0xc23e3a, 0x8fca52];
const PANTS = [BL[2], BL[3], 0x6a5a48, 0x4a4650, 0x7c4a2a, SF[2], 0xd8c8ac, 0x52307c];
const SHOES = [0x56321e, 0x3a2e2e, VI[1], RO[2], 0x3d6cb8];

export function randomLook(seed = 0) {
  const r = rng(Math.imul(seed | 0, 2654435761) + 97); r();
  const pick = (a) => a[(r() * a.length) | 0];
  const child = r() < 0.3, old = !child && r() < 0.14, skin = (r() * 5) | 0;
  const style = child ? pick([0, 0, 1, 3, 5, 5, 4]) : old ? pick([2, 2, 0, 3]) : pick([0, 0, 1, 1, 3, 4, 2]);
  const hair = old ? pick(GREY) : skin >= 3 ? pick([HAIRS[0], HAIRS[5], HAIRS[0], HAIRS[1]]) : pick(HAIRS);
  const hr = r(), hat = hr < 0.52 ? 0 : hr < 0.72 ? 1 : hr < 0.86 ? 2 : 3;
  const shirt = pick(SHIRTS), br = r(), bottom = style === 1 || style === 5 || style === 3 ? (br < 0.4 ? 2 : br < 0.65 ? 1 : 0) : br < 0.4 ? 1 : 0;
  return {
    child, skin, hair, style, hat, hatCol: hat === 3 ? pick([0x6cc05a, 0x5a90dc, 0xe8804c, 0xa874d0]) : pick([RO[1], BL[1], 0x67a63e, VI[0], GU[1], LI[1]]),
    shirt, sleeve: r() < 0.4 ? 1 : 0, motif: (r() * 4) | 0, bottom, pants: bottom === 2 && r() < 0.5 ? shirt : pick(PANTS), shoes: pick(SHOES),
    food: pick([0xff9cb8, GU[1], 0xa8e4c0, 0xf08030]),
  };
}
export function staffLook(role, seed = 0) {
  const r = rng(Math.imul((seed | 0) + 7, 40503) + (role === 'keeper' ? 1 : role === 'janitor' ? 2 : role === 'guard' ? 4 : 3)); r();
  const skin = (r() * 5) | 0, hair = skin >= 3 ? HAIRS[0] : HAIRS[(r() * HAIRS.length) | 0], style = (r() * 2) | 0;
  const base = { child: false, skin, hair, style, sleeve: 1, motif: 0, bottom: 0, shoes: 0x3a2e2e, role };
  if (role === 'janitor') return { ...base, hat: 1, hatCol: BL[1], shirt: BL[0], pants: BL[2], overall: 1, prop: 'broom' };
  if (role === 'guard') return { ...base, hat: 1, hatCol: SF[3], shirt: BL[2], pants: SF[3], overall: 0 };   // nattvakten: mörkblå uniform och keps
  if (role === 'scientist') return { ...base, style: style ? 3 : 0, hat: 0, hatCol: 0, shirt: VI[0], pants: SF[3], coat: 1, glasses: 1 };
  return { ...base, role: 'keeper', hat: 1, hatCol: 0x4c8a36, shirt: 0xd8c890, pants: 0x4c8a36, overall: 1, prop: 'bucket' };
}

const LKEYS = ['child', 'skin', 'hair', 'style', 'hat', 'hatCol', 'shirt', 'sleeve', 'motif', 'bottom', 'pants', 'shoes', 'food', 'overall', 'coat', 'glasses', 'prop'];
const LK = new WeakMap();
function lookKey(l) { let k = LK.get(l); if (!k) { k = LKEYS.map((n) => +l[n] || (l[n] ? String(l[n]) : 0)).join(','); LK.set(l, k); } return k; }

function drawPerson(lk, dir, anim, f) {
  const P = Pix(PERSON.w, PERSON.h);
  const sk = PAL.hud[lk.skin] || PAL.hud[0];
  const hc = lk.hair ?? HAIRS[0], hl = mix(hc, 0xfff0d0, 0.32), hd = mul(hc, 0.7);
  const sh = lk.shirt ?? RO[1], shD = mul(sh, 0.76);
  const pa = lk.pants ?? BL[2], paD = mul(pa, 0.74);
  const shoe = lk.shoes ?? 0x56321e;
  const hat = lk.hat | 0, hcol = lk.hatCol ?? RO[1], hatD = mul(hcol, 0.74), hatL = mix(hcol, 0xffffff, 0.3);
  const child = !!lk.child, side = dir === 3, back = dir === 1, st = lk.style | 0, bottom = lk.bottom | 0;
  const legH = child ? 3 : 5, torH = child ? 5 : 6, headH = child ? 8 : 9, armRows = child ? 3 : 4;
  const base = PERSON.footY, sit = anim === 'sit', cheer = anim === 'cheer', eat = anim === 'eat';
  let jump = 0, bob = 0, step = -1, blink = false; const eatHi = eat && (f & 3) >= 2;
  if (anim === 'walk') { step = f & 3; bob = f & 1 ? -1 : 0; } else if (cheer) jump = f & 1 ? -2 : 0; else if (!sit && !eat) blink = (f & 3) === 3;
  const footY = base + jump;
  const tb = sit ? base - 3 : base - legH + bob + jump, tTop = tb - torH + 1, hTop = tTop - headH, eyeRow = hTop + headH - 4;
  const slv = lk.sleeve ? armRows : Math.min(2, armRows);
  const skinFrom = child ? 1 : 2;       // shorts och kjol: bar hud från den här raden på benet
  const food = (x, y) => { P.px(x, y, lk.food ?? 0xff9cb8); P.px(x, y + 1, GU[2]); };

  if (!side) {
    // ---- ben ----
    if (sit) {
      if (!back) {
        P.rect(3, tb + 1, 6, 2, bottom === 1 ? sk[0] : pa); P.rect(3, tb + 1, 6, 1, pa); P.rect(3, tb + 2, 6, 1, bottom ? sk[1] : paD); P.rect(5, tb + 2, 2, 1, bottom ? sk[2] : mul(paD, 0.8));
        P.rect(3, tb + 3, 2, 1, shoe); P.rect(7, tb + 3, 2, 1, shoe);
      } else { P.rect(3, tb + 1, 6, 2, paD); P.rect(3, tb + 3, 6, 1, mul(paD, 0.8)); }
    } else {
      for (let L = 0; L < 2; L++) {
        const lifted = (step === 0 && L === 0) || (step === 2 && L === 1), end = footY - (lifted ? 1 : 0), x0 = L ? 6 : 3;
        for (let y = tb + 1; y <= end; y++) {
          const k = y - tb - 1, bare = bottom && k >= skinFrom; let c = bare ? sk[0] : pa, cd = bare ? sk[1] : paD;
          if (y === end) c = cd = shoe;
          if (bottom === 2 && k >= skinFrom) { if (L) { P.px(6, y, c); P.px(7, y, cd); } else { P.px(4, y, c); P.px(5, y, cd); } }
          else { P.px(x0, y, c); P.px(x0 + 1, y, c); P.px(x0 + 2, y, cd); }
        }
      }
      if (bottom === 2) { for (let k = 0; k < skinFrom; k++) { P.rect(3 - (k ? 1 : 0), tb + 1 + k, 6 + (k ? 2 : 0), 1, pa); P.px(8 + (k ? 1 : 0), tb + 1 + k, paD); } }
    }
    // ---- bål ----
    const coatH = lk.coat && !sit ? 2 : 0;
    P.rect(3, tTop, 6, torH + coatH, sh); P.rect(8, tTop, 1, torH + coatH, shD); if (!lk.overall) P.rect(3, tb + coatH, 6, 1, shD);
    if (lk.overall) { P.rect(4, tTop + 1, 4, torH - 1, pa); P.px(4, tTop, pa); P.px(7, tTop, pa); P.rect(3, tb, 6, 1, pa); P.px(8, tb, paD); if (!back) { P.px(5, tTop + 2, mix(pa, 0xffffff, 0.3)); P.px(6, tTop + 2, mix(pa, 0xffffff, 0.3)); } else { P.px(5, tTop + 1, sh); P.px(6, tTop + 1, sh); } }
    else if (lk.coat) { if (!back) { P.rect(5, tTop + 1, 1, torH + coatH - 1, VI[2]); P.px(5, tTop, BL[1]); P.px(6, tTop, BL[1]); P.px(7, tTop + 2, BL[2]); } }
    else if (!back) {
      if (lk.motif === 1) P.rect(3, tTop + 2, 6, 1, mix(sh, 0xffffff, 0.45));
      else if (lk.motif === 2) { P.px(5, tTop + 2, 0x3f8438); P.px(6, tTop + 2, 0x6cc05a); P.px(6, tTop + 1, 0x6cc05a); P.px(5, tTop + 3, 0x3f8438); }
      else if (lk.motif === 3) { P.px(5, tTop, sk[0]); P.px(6, tTop, sk[1]); }
    }
    // ---- redskap bakom armen ----
    if (lk.prop === 'broom') { P.rect(10, tTop - 2, 1, base - tTop, TR[1]); P.rect(10, base - 2, 2, 3, GU[2]); P.rect(10, base - 2, 2, 1, RO[2]); P.px(11, base, GU[3]); }
    // ---- armar ----
    const arm = (x, len, shade) => { for (let k = 0; k < len; k++) P.px(x, tTop + k, k < slv ? (shade ? shD : sh) : shade ? sk[1] : sk[0]); P.px(x, tTop + len, shade ? sk[1] : sk[0]); };
    if (cheer) {
      const wv = f & 1 ? 1 : 0;
      for (const [x, s, shade] of [[2, -1, 0], [9, 1, 1]]) { P.px(x, tTop, shade ? shD : sh); for (let k = 1; k <= 3; k++) P.px(x + s, tTop - k, k <= (lk.sleeve ? 3 : 1) ? (shade ? shD : sh) : shade ? sk[1] : sk[0]); P.px(x + s + s * wv, tTop - 4, sk[0]); }
    } else if (eat && !back) {
      arm(2, armRows, 0);
      if (eatHi) P.px(9, tTop, shD); else { P.px(9, tTop, shD); P.px(9, tTop + 1, lk.sleeve ? shD : sk[1]); P.px(10, tTop + 2, sk[0]); food(10, tTop); }
    } else {
      arm(2, armRows + (step === 0 ? 1 : step === 2 ? -1 : 0) - (sit ? 1 : 0), 0); arm(9, armRows + (step === 2 ? 1 : step === 0 ? -1 : 0) - (sit ? 1 : 0), 1);
    }
    if (lk.prop === 'bucket' && !cheer) { P.rect(1, tTop + armRows + 1, 3, 3, STAL[1]); P.rect(1, tTop + armRows + 1, 3, 1, 0x6cc05a); P.px(3, tTop + armRows + 3, STAL[3]); P.px(1, tTop + armRows + 2, STAL[0]); }
    // ---- huvud ----
    const head = (fn) => { for (let r = 0; r < headH; r++) { const ins = r === 0 || r === headH - 1 ? 1 : 0; for (let x = 2 + ins; x <= 9 - ins; x++) fn(x, hTop + r, r); } };
    head((x, y, r) => P.px(x, y, x === 9 || r === headH - 1 ? sk[1] : sk[0]));
    if (!back) {
      if (blink) { P.px(4, eyeRow, sk[2]); P.px(7, eyeRow, sk[2]); } else { P.px(4, eyeRow - 1, EYE); P.px(4, eyeRow, EYE); P.px(7, eyeRow - 1, EYE); P.px(7, eyeRow, EYE); }
      const blush = mix(sk[0], RO[0], 0.55); P.px(3, eyeRow + 1, blush); P.px(8, eyeRow + 1, mix(sk[1], RO[0], 0.5));
      if (cheer) { P.px(5, eyeRow + 2, RO[3]); P.px(6, eyeRow + 2, RO[3]); } else if (eat && f & 1) P.px(5, eyeRow + 2, sk[2]);
      if (lk.glasses) { for (const x of [3, 5, 6, 8]) P.px(x, eyeRow, 0xd8ecff); P.px(4, eyeRow - 1, 0xd8ecff); P.px(7, eyeRow - 1, 0xd8ecff); P.px(4, eyeRow - 2, STAL[2]); P.px(7, eyeRow - 2, STAL[2]); P.px(3, eyeRow - 1, STAL[2]); P.px(8, eyeRow - 1, STAL[2]); P.px(5, eyeRow - 1, STAL[2]); P.px(6, eyeRow - 1, STAL[2]); }
    }
    // ---- hår ----
    if (st === 2) {
      for (let r = 2; r <= 4; r++) { P.px(2, hTop + r, hc); P.px(9, hTop + r, hd); } P.px(4, hTop + 1, mix(sk[0], 0xffffff, 0.45)); P.px(5, hTop + 1, mix(sk[0], 0xffffff, 0.45));
      if (back) { P.rect(2, hTop + 3, 8, 3, hc); P.rect(9, hTop + 3, 1, 3, hd); }
    } else {
      const rows = back ? headH - 3 : 3;
      head((x, y, r) => { if (r < rows) P.px(x, y, x === 9 ? hd : hc); });
      P.px(3, hTop + 1, hl); P.px(4, hTop + 1, hl); P.px(5, hTop + 1, hl); P.px(3, hTop + 2, hl);
      if (back) { P.rect(3, hTop + rows - 1, 6, 1, hd); P.px(4, hTop + 3, hl); P.px(5, hTop + 4, hd); P.px(7, hTop + 3, hd); }
      if (!back) { P.px(2, hTop + 3, hc); P.px(9, hTop + 3, hd); P.px(3, hTop + 3, hc); if (st === 1 || st === 5) { P.px(4, hTop + 3, hc); P.px(8, hTop + 3, hd); } if (st === 0 || st === 3) P.px(2, hTop + 4, hc); }
      if (st === 1) { for (let y = hTop + 4; y <= tTop + 1; y++) { P.px(2, y, hc); P.px(9, y, hd); } if (back) { P.rect(2, hTop + headH - 3, 8, 5, hc); P.rect(9, hTop + headH - 3, 1, 5, hd); P.rect(3, tTop + 1, 6, 1, hd); P.px(2, tTop + 1, -1); P.px(5, hTop + headH - 2, hd); P.px(4, hTop + headH - 1, hl); } }
      if (st === 3) { P.rect(5, hTop - 2, 2, 2, hc); P.px(5, hTop - 2, hl); P.px(6, hTop - 1, hd); }
      if (st === 4) {
        P.rect(3, hTop - 2, 6, 1, hc); P.rect(2, hTop - 1, 8, 1, hc); P.rect(1, hTop, 10, 3, hc); P.rect(10, hTop, 1, 3, hd);
        for (let r = 3; r <= (back ? 5 : 4); r++) { P.px(1, hTop + r, hc); P.px(2, hTop + r, hc); P.px(9, hTop + r, hd); P.px(10, hTop + r, hd); }
        P.px(3, hTop - 1, hl); P.px(4, hTop - 1, hl); P.px(2, hTop, hl); P.px(5, hTop + 1, hc); P.px(6, hTop, hl); P.px(8, hTop + 1, hd);
      }
      if (st === 5) { P.rect(1, hTop + 3, 1, 3, hc); P.rect(10, hTop + 3, 1, 3, hd); P.px(0, hTop + 5, hc); P.px(11, hTop + 5, hd); P.px(1, hTop + 3, RO[1]); P.px(10, hTop + 3, RO[1]); }
    }
    // ---- hatt ----
    if (hat === 1) {
      head((x, y, r) => { if (r < 3) P.px(x, y, x === 9 ? hatD : hcol); }); P.px(3, hTop + 1, hatL); P.px(4, hTop + 1, hatL); P.px(5, hTop, hatL);
      if (!back) { P.rect(2, hTop + 3, 8, 1, hatD); P.rect(3, hTop + 3, 3, 1, hcol); } else { P.rect(2, hTop + 3, 8, 1, hcol); P.px(9, hTop + 3, hatD); P.px(5, hTop + 3, hc); P.px(6, hTop + 3, hc); }
    } else if (hat === 2) {
      P.rect(3, hTop - 1, 6, 3, GU[1]); P.rect(3, hTop - 1, 3, 1, GU[0]); P.rect(8, hTop - 1, 1, 3, GU[2]); P.rect(3, hTop + 1, 6, 1, hcol); P.px(8, hTop + 1, hatD);
      P.rect(0, hTop + 2, 12, 1, GU[0]); P.rect(8, hTop + 2, 4, 1, GU[1]); P.rect(1, hTop + 3, 10, 1, GU[2]); if (!back) { P.rect(3, hTop + 3, 6, 1, mul(sk[1], 0.9)); }
    } else if (hat === 3) {
      P.rect(3, hTop - 1, 6, 1, hcol); P.rect(2, hTop, 8, 3, hcol); P.rect(9, hTop, 1, 3, hatD); P.px(3, hTop, hatL); P.px(4, hTop - 1, hatL);
      P.px(5, hTop - 2, GU[1]); P.px(6, hTop - 2, GU[2]); P.px(3, hTop - 2, GU[1]); P.px(8, hTop - 2, GU[2]);
      if (!back) { P.px(3, hTop + 1, 0xffffff); P.px(8, hTop + 1, 0xffffff); P.px(2, hTop + 3, hcol); P.px(9, hTop + 3, hatD); for (const x of [3, 5, 6, 8]) P.px(x, hTop + 3, 0xffffff); for (let y = hTop + 4; y < hTop + headH - 1; y++) { P.px(2, y, hcol); P.px(9, y, hatD); } }
      else { P.rect(2, hTop + 3, 8, headH - 4, hcol); P.rect(9, hTop + 3, 1, headH - 4, hatD); P.px(5, hTop + 2, GU[1]); P.px(6, hTop + 2, GU[2]); P.px(5, hTop + 5, GU[1]); P.px(6, hTop + 5, GU[2]); }
    }
    if (eatHi && !back) { P.px(8, tTop - 1, sk[0]); P.px(9, tTop - 1, lk.sleeve ? shD : sk[1]); food(7, tTop - 3); }
  } else {
    // ================= från sidan (åt höger) =================
    if (sit) {
      P.rect(4, tb + 1, 6, 2, pa); P.rect(4, tb + 2, 6, 1, paD); if (bottom) P.rect(8, tb + 1, 2, 2, sk[0]);
      P.rect(8, tb + 3, 2, 1, bottom ? sk[1] : paD); P.rect(8, tb + 3 + 0, 3, 1, shoe);
    } else {
      const rows = footY - tb;
      const leg = (dx, far, lift) => {
        const end = footY - lift;
        for (let y = tb + 1; y <= end; y++) {
          const k = y - tb - 1, d = Math.round((dx * k) / Math.max(1, rows - 1)), bare = bottom && k >= skinFrom;
          if (y === end) { P.rect(5 + d, y, 4, 1, shoe); continue; }
          const c = bare ? (far ? sk[1] : sk[0]) : far ? paD : pa;
          P.rect(5 + d, y, 3, 1, c); if (!far && !bare) P.px(7 + d, y, paD);
        }
      };
      if (step === 0) { leg(-2, true, 1); leg(2, false, 0); } else if (step === 2) { leg(2, true, 0); leg(-2, false, 1); } else leg(0, false, 0);
      if (bottom === 2) { P.rect(4, tb + 1, 6, skinFrom, pa); P.rect(4, tb + skinFrom, 6, 1, paD); }
    }
    const coatH = lk.coat && !sit ? 2 : 0;
    P.rect(4, tTop, 5, torH + coatH, sh); P.rect(8, tTop, 1, torH + coatH, shD); if (!lk.overall) P.rect(4, tb + coatH, 5, 1, shD);
    if (lk.overall) { P.rect(6, tTop + 2, 3, torH - 2, pa); P.rect(4, tb, 5, 1, pa); P.px(6, tTop, pa); P.px(6, tTop + 1, pa); P.px(8, tb, paD); }
    if (lk.coat) { P.px(8, tTop, BL[1]); P.rect(8, tTop + 1, 1, torH + 1, VI[2]); }
    if (lk.prop === 'broom') { P.rect(9, tTop - 2, 1, base - tTop, TR[1]); P.rect(9, base - 2, 2, 3, GU[2]); P.rect(9, base - 2, 2, 1, RO[2]); }
    // arm
    if (cheer) { const wv = f & 1 ? 1 : 0; P.px(6, tTop + 1, shD); P.px(7, tTop, shD); P.px(8, tTop - 1, lk.sleeve ? shD : sk[1]); P.px(9, tTop - 2, lk.sleeve ? shD : sk[1]); P.px(10, tTop - 3 - wv, sk[0]); }
    else if (eat) {
      if (eatHi) { P.px(6, tTop + 1, shD); P.px(7, tTop + 1, shD); P.px(8, tTop, lk.sleeve ? shD : sk[1]); P.px(9, tTop - 1, sk[0]); food(10, tTop - 3); }
      else { P.px(6, tTop + 1, shD); P.px(6, tTop + 2, shD); P.px(7, tTop + 3, lk.sleeve ? shD : sk[1]); P.px(8, tTop + 3, sk[0]); food(9, tTop + 1); }
    } else {
      const sw = step === 0 ? -1 : step === 2 ? 1 : 0, len = armRows - (sit ? 1 : 0);
      for (let k = 0; k < len; k++) P.px(6 + Math.round((sw * k) / 2), tTop + 1 + k, k < slv ? shD : sk[1]);
      P.px(6 + Math.round((sw * len) / 2), tTop + 1 + len, sk[0]);
    }
    if (lk.prop === 'bucket' && !cheer) { P.rect(5, tTop + armRows + 2, 3, 3, STAL[1]); P.rect(5, tTop + armRows + 2, 3, 1, 0x6cc05a); P.px(7, tTop + armRows + 4, STAL[3]); }
    // huvud
    const head = (fn) => { for (let r = 0; r < headH; r++) { const ins = r === 0 || r === headH - 1 ? 1 : 0; for (let x = 2 + ins; x <= 9 - ins; x++) fn(x, hTop + r, r); } };
    head((x, y, r) => P.px(x, y, r === headH - 1 ? sk[1] : sk[0]));
    P.px(10, eyeRow, sk[0]); P.px(10, eyeRow + 1, sk[1]);
    if (blink) P.px(7, eyeRow, sk[2]); else { P.px(7, eyeRow - 1, EYE); P.px(7, eyeRow, EYE); }
    P.px(8, eyeRow + 1, mix(sk[0], RO[0], 0.55)); P.px(4, eyeRow, sk[1]); P.px(4, eyeRow + 1, sk[2]);
    if (cheer) P.px(8, eyeRow + 2, RO[3]); else if (eat && f & 1) P.px(8, eyeRow + 2, sk[2]);
    if (lk.glasses) { P.px(6, eyeRow, 0xd8ecff); P.px(8, eyeRow, 0xd8ecff); P.px(7, eyeRow - 1, 0xd8ecff); P.px(5, eyeRow - 1, STAL[2]); P.px(4, eyeRow - 1, STAL[2]); P.px(6, eyeRow - 1, STAL[2]); P.px(8, eyeRow - 1, STAL[2]); }
    // hår
    if (st === 2) { P.rect(2, hTop + 2, 3, 3, hc); P.px(2, hTop + 5, hc); P.px(5, hTop + 1, mix(sk[0], 0xffffff, 0.45)); }
    else {
      head((x, y, r) => { if (r < 3) P.px(x, y, hc); }); P.px(3, hTop + 1, hl); P.px(4, hTop + 1, hl); P.px(5, hTop + 1, hl); P.px(8, hTop + 2, hd); P.px(9, hTop + 2, hd);
      P.rect(2, hTop + 3, 2, 2, hc); P.px(2, hTop + 5, hc); P.px(4, hTop + 3, hc);
      if (st === 1) { P.rect(2, hTop + 3, 3, headH - 1, hc); P.rect(2, hTop + headH + 1, 3, 1, hd); P.px(8, hTop + 3, hc); P.px(9, hTop + 3, hd); }
      if (st === 5) { P.px(8, hTop + 3, hc); P.rect(1, hTop + 4, 1, 3, hc); P.px(0, hTop + 6, hc); P.px(1, hTop + 4, RO[1]); }
      if (st === 3) { P.px(1, hTop + 2, hc); P.rect(0, hTop + 3, 2, 3, hc); P.px(0, hTop + 6, hd); P.px(1, hTop + 2, RO[1]); }
      if (st === 4) { P.rect(3, hTop - 2, 6, 1, hc); P.rect(2, hTop - 1, 8, 1, hc); P.rect(1, hTop, 10, 3, hc); P.rect(1, hTop + 3, 3, 3, hc); P.px(3, hTop - 1, hl); P.px(4, hTop - 1, hl); P.px(2, hTop, hl); P.px(9, hTop + 2, hd); P.px(10, hTop + 2, hd); P.px(2, hTop + 5, hd); }
    }
    // hatt
    if (hat === 1) { head((x, y, r) => { if (r < 3) P.px(x, y, hcol); }); P.px(3, hTop + 1, hatL); P.px(4, hTop + 1, hatL); P.px(5, hTop, hatL); P.rect(5, hTop + 3, 7, 1, hatD); P.rect(5, hTop + 2, 5, 1, hcol); P.px(9, hTop + 2, hatD); }
    else if (hat === 2) { P.rect(3, hTop - 1, 6, 3, GU[1]); P.rect(3, hTop - 1, 3, 1, GU[0]); P.rect(8, hTop - 1, 1, 3, GU[2]); P.rect(3, hTop + 1, 6, 1, hcol); P.rect(0, hTop + 2, 12, 1, GU[0]); P.rect(8, hTop + 2, 4, 1, GU[1]); P.rect(1, hTop + 3, 10, 1, GU[2]); P.rect(6, hTop + 3, 4, 1, mul(sk[1], 0.9)); }
    else if (hat === 3) {
      P.rect(3, hTop - 1, 6, 1, hcol); P.rect(2, hTop, 8, 3, hcol); P.rect(2, hTop + 3, 4, headH - 4, hcol); P.px(3, hTop, hatL); P.px(4, hTop - 1, hatL); P.rect(2, hTop + headH - 2, 3, 1, hatD);
      P.px(8, hTop + 1, 0xffffff); P.px(7, hTop + 3, 0xffffff); P.px(9, hTop + 3, 0xffffff); P.px(10, hTop + 2, hcol); P.px(10, hTop + 1, hatD);
      P.px(4, hTop - 2, GU[1]); P.px(6, hTop - 2, GU[2]); P.px(1, hTop + 1, GU[1]); P.px(1, hTop + 4, GU[2]);
    }
  }
  P.kontur();
  skug(P, 5.5, base, 4.4, 1.2, 0.26);
  return P.canvas();
}

// safarijeepen (rapportens del 31): 26×18, vänd åt höger, sand med grön rand, randigt soltak och n passagerare
const JEEP_HUD = [PAL.hud[0][0], PAL.hud[2][0], PAL.hud[4][0], PAL.hud[1][0]];
export function jeep(n = 0, frame = 0, face = 'r') {
  const left = face === 'l';
  if (face === 'u' || face === 'd') return jeepFram(n, frame, face === 'd');
  const key = `jeep:${n}:${frame & 1}:${left ? 1 : 0}`;
  return cached(key, () => {
    const P = Pix(26, 18), b = frame & 1 ? 1 : 0;
    // passagerarna bakom sidan
    for (let i = 0; i < Math.min(4, n); i++) { const x = 6 + i * 3; P.rect(x, 5 + b, 2, 2, JEEP_HUD[i]); P.rect(x, 4 + b, 2, 1, SD[2]); }
    // soltaket och stolparna
    P.rect(4, 3 + b, 1, 6, ST[3]); P.rect(16, 3 + b, 1, 6, ST[3]);
    for (let x = 3; x <= 17; x++) { P.px(x, 2 + b, ((x >> 1) & 1) ? GR[2] : VI[0]); P.px(x, 3 + b, ((x >> 1) & 1) ? GR[3] : VI[1]); }
    // karossen
    P.rect(2, 8 + b, 21, 5, SD[1]); P.rect(2, 8 + b, 21, 1, SD[0]); P.rect(2, 12 + b, 21, 1, SD[3]);
    P.rect(17, 7 + b, 6, 2, SD[1]); P.rect(17, 7 + b, 6, 1, SD[0]);   // motorhuven
    P.rect(16, 5 + b, 1, 3, STAL[1]); P.px(17, 5 + b, VA[0]);   // vindrutan
    P.rect(2, 10 + b, 21, 1, GR[3]);   // randen
    P.px(22, 9 + b, GU[0]); P.px(2, 9 + b, RO[2]);   // lyktor
    // hjulen
    for (const cx of [6, 18]) { ell(P, cx, 14.5, 2.6, 2.6, JO[4]); P.px(cx, 14, ST[1]); P.px(cx + (frame & 1 ? 1 : -1), 15, ST[3]); }
    P.kontur(); skug(P, 13, 17, 11, 1.5);
    const c = P.canvas(); return left ? flipX(c) : c;
  });
}
// jeepen framifrån (på väg nedåt) eller bakifrån (uppåt): 18×18
function jeepFram(n, frame, fram) {
  return cached(`jeepf:${n}:${frame & 1}:${fram ? 1 : 0}`, () => {
    const P = Pix(18, 18), b = frame & 1 ? 1 : 0;
    for (let i = 0; i < Math.min(4, n); i++) { const x = 3 + i * 3; P.rect(x, 5 + b, 2, 2, JEEP_HUD[i]); P.rect(x, 4 + b, 2, 1, SD[2]); }
    P.rect(2, 3 + b, 1, 6, ST[3]); P.rect(15, 3 + b, 1, 6, ST[3]);
    for (let x = 1; x <= 16; x++) { P.px(x, 2 + b, ((x >> 1) & 1) ? GR[2] : VI[0]); P.px(x, 3 + b, ((x >> 1) & 1) ? GR[3] : VI[1]); }
    if (fram) { P.rect(4, 7 + b, 10, 2, VA[0]); P.rect(4, 7 + b, 10, 1, VA[1]); P.px(4, 8 + b, STAL[1]); P.px(13, 8 + b, STAL[1]); }
    P.rect(1, 9 + b, 16, 5, SD[1]); P.rect(1, 9 + b, 16, 1, SD[0]); P.rect(1, 13 + b, 16, 1, SD[3]); P.rect(1, 12 + b, 16, 1, GR[3]);
    if (fram) { for (let x = 6; x <= 11; x += 2) P.rect(x, 10 + b, 1, 2, SD[3]); P.px(3, 10 + b, GU[0]); P.px(14, 10 + b, GU[0]); }
    else { ell(P, 9, 10.5 + b, 2.2, 2, JO[4]); P.px(9, 10 + b, ST[1]); P.px(2, 10 + b, RO[2]); P.px(15, 10 + b, RO[2]); }
    P.rect(1, 14, 3, 3, JO[4]); P.rect(14, 14, 3, 3, JO[4]); P.px(2, 14 + (frame & 1), ST[3]); P.px(15, 14 + (frame & 1), ST[3]);
    P.kontur(); skug(P, 9, 17, 8, 1.2);
    return P.canvas();
  });
}
export function person(look, dir = 0, anim = 'idle', frame = 0) {
  look = look || DEFAULT_LOOK; dir &= 3;
  if (!PERSON.anims[anim]) anim = 'idle';
  const n = PERSON.anims[anim], f = (((frame | 0) % n) + n) % n, key = 'p:' + lookKey(look) + ':' + dir + ':' + anim + ':' + f;
  return cached(key, () => (dir === 2 ? flipX(person(look, 3, anim, f)) : drawPerson(look, dir, anim, f)));
}
const DEFAULT_LOOK = randomLook(1);

// =====================================================================================================
// SKRÄP  (6×6: 0 papper, 1 burk, 2 glasspinne, 3 påse)
// =====================================================================================================
export function litter(kind = 0) {
  kind = ((kind | 0) % 4 + 4) % 4;
  return cached('l:' + kind, () => {
    const P = Pix(6, 6);
    if (kind === 0) art(P, 0, 0, ['......', '..ww..', '.wWvw.', '.wvww.', '..wv..', '......'], { w: VI[0], W: 0xffffff, v: VI[2] });
    else if (kind === 1) art(P, 0, 0, ['......', '......', '.srrR.', '.sRrR.', '......', '......'], { s: ST[0], r: RO[1], R: RO[2] });
    else if (kind === 2) art(P, 0, 0, ['......', '.pp...', '.pP...', '..t...', '...t..', '....t.'], { p: 0xff9cb8, P: 0xe0708c, t: TR[0] });
    else art(P, 0, 0, ['......', '.b.b..', '.bbbB.', '.bybB.', '.bbBB.', '......'], { b: PP[2], B: PP[4], y: RO[1] });
    P.kontur();
    return P.canvas();
  });
}
