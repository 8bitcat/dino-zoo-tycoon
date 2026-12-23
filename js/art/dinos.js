// dinos.js – alla dinosaurier och ägg i Dino Zoo Tycoon (omritade 23 dec 2026), ritade i kod i Drömgården-stilen.
// Gränssnittet står i docs/GRAFIK.md, avsnitt A. Allt ritas i bildpunkter (1 bildpunkt = 1 spelpixel) och vänt ÅT HÖGER.
//
// Så är det byggt: kroppen är EN mjuk volym (form.js, tube) från svansspetsen över ryggen till nacken. Magen är ljus,
// ryggen har artens mönster, och mönstret följer kroppen när den rör sig. Huvud, ben, armar, horn, plattor, segel och
// fjädrar är egna delar framför eller bakom kroppen. Ungen har egna mått: stort huvud, stora ögon och korta ben.
//
// Fotpunkten: fötternas mitt ligger på x = w/2, och footY är marklinjen (raden närmast under fötterna).
// Motorn ritar alltså bilden på (x - w/2, y - footY). Markskuggan ingår i bilden och ligger kvar på marken i hopp.
import { Pix, mix, mul, hash, rng, cached } from './kit.js';
import { Form, ramp, kurva } from './form.js';
import { SPECIES } from '../data.js';

const INK = 0x2a1c1e, CREAM = 0xfff8ec;
const R = Math.round, rad = (d) => d * Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const lp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const mod = (a, n) => ((a % n) + n) % n;

export const ANIMS = { idle: 4, walk: 4, eat: 4, sleep: 2, happy: 4, roar: 2 };

/* =====================================================  färger  ===================================================== */
const MUT = {
  albino: { col: [0xfbe6dc, 0xd8a8a4, 0xfffaf4, 0xffa4b4], eye: 0xd83a60 },
  gold: { col: [0xf2c03c, 0xa06818, 0xfff0a0, 0xe08a28], eye: INK },
  neon: { col: [0x2ed69a, 0x147a78, 0xc8ffd0, 0xe8ff70], eye: INK },
  crystal: { col: [0x8cd4f0, 0x4680c4, 0xe4faff, 0xf4ffff], eye: 0x284a88 },
  shadow: { col: [0x5a3884, 0x24163c, 0x8058ac, 0xc078f0], eye: 0xfff070 },
  sten: { col: [0xb4aa9c, 0x6c645e, 0xccc2b2, 0x968c80], eye: 0x443e3c },   // parkens staty
  plysch: { col: [0x84cc5c, 0x4a9450, 0xf6f0c0, 0xf08c4c], eye: INK },
  frost: { col: [0xd4e2f4, 0x6a84b0, 0xffffff, 0x5cc0f0], eye: 0x284a88 },   // bara ur vinterägget
};
// ryggens mönster per kroppsform: [sort, färg, steg]
const MONSTER = {
  tiny_biped: ['rand', 'det', 4], beak_small: ['flack', 'dark', 3], ostrich: ['sadel', 'dark'], raptor: ['rand', 'dark', 4], dome: ['rand', 'dark', 5], duckbill: ['rand', 'dark', 6],
  crest_biped: ['flack', 'dark', 3], big_biped: ['rand', 'dark', 5], rex: ['rand', 'dark', 7], sail: ['rand', 'dark', 6], claws: ['sadel', 'dark'], frill_quad: ['flack', 'dark', 3],
  plates: ['flack', 'dark', 4], armor: ['sadel', 'dark'], horns: ['sadel', 'dark'], longneck: ['flack', 'det', 5], flyer: ['sadel', 'dark'], giant_flyer: ['sadel', 'dark'],
  fish_swim: ['sadel', 'dark'], neck_swim: ['flack', 'dark', 4], croc_swim: ['rand', 'dark', 6],
};
function farger(col, mut, body) {
  const M = mut ? MUT[mut] : null; if (M) col = M.col;
  const [bas, mork, mage, det] = col, ro = { shift: 14 };
  const skin = ramp(bas, 6, { ...ro, mid: 2 }), dk = ramp(mix(bas, mork, 0.62), 6, { ...ro, mid: 2 }), be = ramp(mage, 6, { mid: 2, dark: 0.42 }), de = ramp(det, 6, { mid: 2 });
  const C = { skin, dk, be, de, bas, mork, mage, det, mut, eye: M ? M.eye : INK, lid: mix(mork, INK, 0.3), mouth: mix(mork, 0x5a1420, 0.6),
    far: ramp(mix(bas, mork, 0.72), 6, { mid: 2 }), farDet: ramp(mix(det, mork, 0.4), 6, { mid: 2 }),
    horn: mut === 'shadow' ? ramp(0xc8b0e8, 5) : ramp(0xf0e2c4, 5, { dark: 0.4 }), klo: mut === 'shadow' ? 0xd8c0f0 : 0xf6ead0, beak: ramp(mix(det, mork, 0.25), 5) };
  const [sort, vad, steg = 4] = MONSTER[body] || ['sadel', 'dark'], pr = vad === 'det' ? de : dk;
  // mönstret: u = längs kroppen, v = -1 rygg … 1 mage, k = skalan
  C.mat = (k, n = 0) => (u, v) => {
    if (v > 0.42) return be;
    const uu = u / k;
    if (mut === 'gold') return v < -0.35 && hash(R(uu), R(v * 4), 3) < 0.16 ? [skin, 0.6] : skin;
    if (mut === 'neon') return mod(R(uu), 5) < 2 && v < 0.2 ? de : skin;
    if (mut === 'crystal') return mod(R(uu + v * 4), 7) === 0 ? [be, 0.3] : mod(R(uu - v * 5), 9) === 0 ? dk : skin;
    if (mut === 'shadow') return hash(R(uu), R(v * 5), 9) < 0.06 ? [de, 0.3] : skin;
    if (mut === 'frost') return v < -0.5 && hash(R(uu), 1, 6) < 0.6 ? be : hash(R(uu), R(v * 4), 8) < 0.06 ? de : skin;
    if (mut === 'albino') return hash(R(uu / 2), R(v * 3), 5) < 0.06 ? de : skin;
    if (n) return skin;
    if (sort === 'rand') { const m = mod(uu, steg), l = -0.05 - 0.5 * hash(Math.floor(uu / steg), 3, 7); return m < steg * 0.42 && v < l + 0.25 - Math.abs(m - steg * 0.2) * 0.12 ? pr : skin; }
    if (sort === 'flack') { const q = steg * 1.1, a = Math.floor(uu / q), b = Math.floor((v + 1) * 2.2), h = hash(a, b, 21), cx = (a + 0.25 + h * 0.5) * q, cy = (b + 0.5) / 2.2 - 1; return h < 0.62 && v < 0.2 && ((uu - cx) / (q * 0.36)) ** 2 + ((v - cy) / 0.2) ** 2 < 1 ? pr : skin; }
    return v < -0.42 + 0.12 * Math.sin(uu * 0.9) ? pr : skin;
  };
  return C;
}

/* ======================================================  poser  ===================================================== */
function poseOf(anim, f, fly, swim) {
  const p = { anim, bob: 0, hop: 0, eat: 0, tail: 0, step: -1, blink: 0, open: 0, lie: 0, happy: 0, br: 0, fly: -1, f };
  if (anim === 'idle') { p.tail = [0, 1, 0, -1][f]; p.br = (f === 1 || f === 2) ? 1 : 0; p.blink = f === 3 ? 1 : 0; }
  else if (anim === 'walk') { p.step = f; p.bob = f & 1; p.tail = [1, 0, -1, 0][f]; if (fly) p.fly = f; }
  else if (anim === 'eat') { p.eat = [0.55, 1, 1, 0.9][f]; p.open = f === 2 ? 1 : 0; p.tail = f === 1 ? 1 : 0; p.chew = f === 3 ? 1 : 0; }
  else if (anim === 'sleep') { p.lie = 1; p.br = f; }
  else if (anim === 'happy') { p.hop = [0, 2, 3, 1][f]; p.happy = 1; p.open = 1; p.tail = [1, -1, 1, -1][f]; if (fly) p.fly = f; }
  // vrålet (rapport 2, r2a9): huvudet upp, gapet stort, svansen rak bakåt
  else if (anim === 'roar') { p.eat = [-0.3, -0.42][f]; p.open = 1; p.roar = 1; p.tail = [1, -1][f]; }
  // havsödlan hoppar högt ur vattnet när den är glad (vattenshowen)
  if (swim && anim === 'happy') { p.hop = [0, 6, 10, 4][f]; p.jump = 1; }
  return p;
}
// stegets fyra lägen: [framåt, lyft]
const STEG = [[1, 0], [0, 0], [-1, 0], [0, 1]];

/* =====================================================  måttstocken  ================================================ */
// samma gränssnitt som Form men mäter bara (används vid start, så att alla 1 000 rutor slipper ritas)
function Matare() {
  const b = { x0: 0, x1: 0, y0: 0, y1: 0 }, a = (x, y, r = 0) => { b.x0 = Math.min(b.x0, x - r); b.x1 = Math.max(b.x1, x + r); b.y0 = Math.min(b.y0, y - r); b.y1 = Math.max(b.y1, y + r); };
  const M = { b, part: () => M, ell: (x, y, rx, ry) => (a(x, y, Math.max(rx, ry)), M), cap: (x0, y0, x1, y1, r0, r1) => (a(x0, y0, r0), a(x1, y1, r1), M), tube: (p) => (p.forEach((q) => a(q[0], q[1], q[2])), M),
    poly: (p) => (p.forEach((q) => a(q[0], q[1])), M), line: (x0, y0, x1, y1) => (a(x0, y0), a(x1, y1), M), px: (x, y) => (a(x, y), M), add: () => M, addLine: () => M, has: () => false };
  return M;
}

/* =====================================================  huvudet  ==================================================== */
// hd = skallens mitt, ang = nosens riktning. h: r skalle, len nos, r1 nosspets, typ: 'rov' | 'vaxt' | 'nabb'
function ogat(F, x, y, p, C, s) {
  x = R(x); y = R(y);
  if (p.lie || p.blink) { for (let i = 0; i < Math.max(2, s); i++) F.px(x + i, y + 1, C.lid); return; }
  if (p.happy && s > 1) { F.px(x - 1, y + 1, C.eye); F.px(x, y, C.eye); F.px(x + 1, y, C.eye); F.px(x + 2, y + 1, C.eye); return; }
  if (s <= 1) { F.px(x, y, C.eye); F.px(x, y + 1, C.eye); return; }
  const vit = C.mut === 'shadow' ? 0xffffe0 : 0xffffff;
  if (s === 2) { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) F.px(x + a, y + b, C.eye); F.px(x, y, vit); return; }
  for (let j = 0; j < s + 1; j++) for (let i = 0; i < s; i++) if (!((j === 0 || j === s) && i === s - 1)) F.px(x + i, y + j, C.eye);
  F.px(x, y, vit); F.px(x + 1, y, vit); F.px(x, y + 1, vit); F.px(x + s - 1, y + s - 1, mix(C.eye, 0xffffff, 0.35));
}
function huvud(F, x, hd, ang, h, p, C, drag) {
  const ca = Math.cos(ang), sa = Math.sin(ang), hr = h.r, k = x.k;
  const hp = (al, up) => [hd[0] + ca * al - sa * up, hd[1] - sa * al - ca * up], hl = (al, up) => hp(al * hr, up * hr);
  Object.assign(x, { hd, ha: ang, hr, hp, hl, h });
  const gap = p.open ? (h.open ?? 0.42) * (p.roar ? 1.45 : 1) : p.chew ? 0.16 : 0, drop = (h.drop || 0) * hr;
  if (drag.head) drag.head(F, x, C, p);
  // underkäken
  const j0 = hp(-hr * 0.1, -hr * 0.58), a2 = ang - gap, jl = h.len - h.r1 * 0.35, j1 = [j0[0] + Math.cos(a2) * jl, j0[1] - Math.sin(a2) * jl - 0], jr = Math.max(0.7, h.r1 * (h.jaw ?? 0.62) * (gap > 0.2 ? 0.72 : 1));
  F.part({ mjuk: true, shadow: false });
  if (gap > 0.1 && h.len > 3) { const t = hp(h.len * 0.86, -hr * 0.2 - drop); F.poly([hp(0, -hr * 0.1), t, [j1[0], j1[1] - jr * 0.4], j0], [C.mouth, C.mouth], { bev: 0 }); if (hr > 3) F.line(lp(j0, j1, 0.3)[0], lp(j0, j1, 0.3)[1] - 1, lp(j0, j1, 0.75)[0], lp(j0, j1, 0.75)[1] - 1, [0xf08090, 0xd86074], 0.5); }
  F.cap(j0[0], j0[1], j1[0], j1[1], hr * 0.44, jr, h.nabb ? C.beak : h.tand && gap > 0.2 ? C.skin : C.be);
  if (h.tand && gap > 0.2) for (let a = 0.55; a < 1.01; a += h.tand / jl) { const q = lp(j0, j1, a); F.px(q[0], q[1] - lerp(hr * 0.44, jr, a) - 0.4, CREAM); }
  // skallen och nosen
  F.part({ mjuk: true, line: gap > 0.1 || h.linje !== false });
  const tip = hp(h.len, -drop), mid = hp(h.len * 0.5, (h.panna ?? 0.05) * hr - drop * 0.35), rm = lerp(hr, h.r1, 0.5) * (h.mid ?? 1), sk = C.mat(k, 1);
  F.tube([[...hp(-hr * 0.25, 0), hr * 0.96], [...hd, hr], [...mid, rm], [...tip, h.r1]], (u, v) => { if (h.nabb && u > (h.len + hr * 0.25) * (1 - h.nabb)) return C.beak; return v > 0.6 && !h.nabb ? C.be : sk(u, Math.min(v, 0.3)); });
  // tänder
  if (h.tand) for (let a = hr * 0.75; a < h.len + h.r1 * 0.4; a += h.tand) { const t = Math.min(1, a / h.len), q = hp(a, -lerp(hr * 0.86, h.r1, t) - drop * t); F.px(q[0], q[1], CREAM); if (gap > 0.1 && hr > 4) F.px(q[0], q[1] + 1, CREAM); }
  // ögat, näsborren och kinden
  const s = h.oga ?? (hr < 2.3 ? 1 : hr < 4.4 ? 2 : 3), e = hp(hr * (h.ex ?? 0.15) - s / 2, hr * (h.ey ?? 0.3) + s / 2);
  if (h.bryn && !p.lie) { F.line(e[0] - 1, e[1] - 1, e[0] + s, e[1] - (p.roar ? 0 : 1), C.dk, 0.1); F.line(e[0] - 1, e[1] - 2, e[0] + s, e[1] - 2, C.skin, 0.75); }
  ogat(F, e[0], e[1], p, C, s);
  if (hr >= 2.6 && !h.nabb) { const q = hp(h.len + h.r1 * 0.2, h.r1 * 0.45 - drop); F.px(q[0], q[1], C.lid); }
  if (hr >= 3) { const q = hp(hr * 0.2, -hr * 0.42), ro = mix(C.bas, 0xff7088, 0.42); if (p.happy || x.baby) { F.px(q[0], q[1], ro); F.px(q[0] + 1, q[1], ro); } }
  if (drag.headPost) drag.headPost(F, x, C, p);
}
function huvudmal(n0, N, h, idle, eat, lie) {
  if (lie) return [n0[0] + Math.max(N.len * 0.9, h.r * 1.3), -(h.r * 0.95 + 0.5)];
  if (!eat) return idle;
  if (eat < 0) return [idle[0] - N.len * 0.12 + eat * 2, idle[1] + eat * (h.r + 1.5)];
  const nos = Math.sin(rad((h.eat ?? 30) * 0.95 - (h.ang || 0))) * h.len + h.r1 + (h.drop || 0) * h.r + 1.2, gy = -Math.max(h.r + 1.4, nos), dyy = gy - n0[1]; let t = [n0[0] + Math.max(N.len * 0.6, Math.sqrt(Math.max(0, N.len * N.len - dyy * dyy))), gy];
  const vx = t[0] - n0[0], vy = t[1] - n0[1], l = Math.hypot(vx, vy), mx = N.len * (N.str ?? 1.6) + 1; if (l > mx) t = [n0[0] + vx / l * mx, n0[1] + vy / l * mx];
  return lp(idle, t, eat);
}
// svansen från höften och bakåt: [spets … rot]
function svans(q, T, a, lie, r) {
  const n = 5, sl = T.len / n, ut = []; let x = q[0], y = q[1];
  for (let i = 1; i <= n; i++) { const t = i / n, rr = Math.max(T.r1 ?? 0.6, r * (T.tj ?? 0.8) * (1 - t) ** 1.05); if (!lie) a += rad(T.curl || 0); x += Math.cos(a) * sl; y -= Math.sin(a) * sl; if (y > -rr - 0.5) y = -rr - 0.5; ut.push([x, y, rr]); }
  return ut.reverse();
}

/* ==================================================  tvåbenta  ====================================================== */
function tben(F, c, hip, st, far, C, p, drag, x) {
  const L = c.leg, hop = p.hop || 0, H = -hip[1] - hop, mR = far ? C.far : C.skin, k = x.k, o = far ? { dl: -0.12 } : {};
  F.part({ mjuk: true, shadow: !far, line: !far });
  if (p.lie) { F.ell(hip[0] + L.r0 * 0.5, -L.r0 * 0.95 - 0.4, L.r0 * 1.25, L.r0, mR, o); F.cap(hip[0] + L.r0, -L.r1 - 0.3, hip[0] + L.r0 + L.fot, -L.r1 - 0.3, L.r1, L.r1 * 0.8, mR, o); return; }
  const dx = st[0] * L.s, ly = st[1] * Math.max(1, L.s * 0.6), fx = hip[0] + dx + (L.fx || 0), fy = -hop - ly;
  const kn = [hip[0] + H * 0.2 + dx * 0.5, hip[1] + H * 0.4], an = [fx - H * 0.13, fy - H * 0.24];
  F.cap(kn[0], kn[1], an[0], an[1], L.r0 * 0.56, L.r1, mR, o);
  F.cap(an[0], an[1], fx, fy - L.r1 - 0.2, L.r1, L.r1 * 0.95, mR, o);
  F.cap(fx, fy - L.r1 * 0.8 - 0.3, fx + L.fot, fy - 0.9, L.r1 * 0.95, Math.max(0.5, L.r1 * 0.62), mR, o);
  if (!far) { const kl = Math.max(1, R(L.r1 * 0.7)); for (let i = 0; i < kl; i++) F.px(fx + L.fot + L.r1 * 0.5 - i * 2, fy - 1, C.klo); }
  if (!far) F.part({ mjuk: true, line: false });
  F.tube([[hip[0] + dx * 0.1 - L.r0 * 0.1, hip[1] + L.r0 * 0.1, L.r0 * 0.96], [hip[0] + dx * 0.25 + L.r0 * 0.3, hip[1] + L.r0 * 0.75, L.r0 * 0.86], [kn[0], kn[1], L.r0 * 0.58]], () => mR, o);
  if (!far && drag.fot) drag.fot(F, x, C, p, [fx + L.fot, fy]);
}
function tarm(F, x, A, aS, aa, C, far, p, drag) {
  const k = x.k, el = [aS[0] + Math.cos(aa - 0.5) * A.len * 0.55, aS[1] - Math.sin(aa - 0.5) * A.len * 0.55], ha = [el[0] + Math.cos(aa + 0.55) * A.len * 0.55, el[1] - Math.sin(aa + 0.55) * A.len * 0.55], m = far ? C.far : C.skin;
  if (el[1] > -1) el[1] = -1; if (ha[1] > -1) ha[1] = -1;
  F.part({ mjuk: true, shadow: !far, line: !far }); if (drag.vinge) drag.vinge(F, x, C, aS, el, ha, far);
  F.cap(aS[0], aS[1], el[0], el[1], A.r * 1.25, A.r, m); F.cap(el[0], el[1], ha[0], ha[1], A.r, A.r * 0.75, m);
  if (drag.hand) drag.hand(F, x, C, p, ha, far); else { F.px(ha[0] + 1, ha[1], C.klo); if (A.r > 0.9) F.px(ha[0] + 1, ha[1] + 1, C.klo); }
}
function biped(F, c, p, C, drag) {
  const lie = p.lie, hop = p.hop || 0, eat = p.eat || 0, k = c.k;
  const th = lie ? 0 : rad(c.pitch + eat * (c.eatP ?? -20)), dx = Math.cos(th), dy = -Math.sin(th);
  const hy = lie ? -c.r0 - 0.4 : -c.H - hop + (p.bob || 0) * 0.8, hip = [0, hy], ch = [dx * c.L, hy + dy * c.L + (lie ? c.r0 - c.r1 : 0)];
  const x = { c, k, hip, ch, lie, baby: c.baby, dx, dy };
  const T = c.tail, ta = lie ? Math.PI + 0.02 : Math.PI - rad(T.up || 0) - (p.tail || 0) * (T.wag ?? 0.1) - eat * 0.2;
  const sv = svans([hip[0] - dx * c.r0 * 0.3, hip[1] - c.r0 * 0.12], T, ta, lie, c.r0);
  const N = c.neck, na = rad(N.ang) + (th - rad(c.pitch)) * 0.5, n0 = [ch[0] + dx * c.r1 * 0.15, ch[1] - c.r1 * 0.3];
  const hd = huvudmal(n0, N, c.head, [n0[0] + Math.cos(na) * N.len, n0[1] - Math.sin(na) * N.len + (p.br ? 0.8 : 0)], eat, lie);
  const ha = lie ? 0 : rad(c.head.ang || 0) - eat * rad(c.head.eat ?? 30);
  const bend = N.len * (N.s ?? 0.16), nm = lp(n0, hd, 0.5); nm[0] -= Math.sin(na) * -bend * (eat > 0.3 ? -0.6 : 1); nm[1] += Math.cos(na) * bend * (eat > 0.3 ? -0.6 : 1) * 0.5;
  const an = [hip[0] + dx * c.L * 0.5, (hip[1] + ch[1]) / 2 + c.r0 * (c.buk ?? 0.12) + (p.br ? 0.3 : 0)];
  const pts = [...sv, [hip[0], hip[1], c.r0], [an[0], an[1], lerp(c.r0, c.r1, 0.42)], [ch[0], ch[1], c.r1], [nm[0], nm[1], N.r], [hd[0] - Math.cos(ha) * c.head.r * 0.2, hd[1], N.r1 ?? N.r * 0.9]];
  Object.assign(x, { S: kurva(pts), n0, hd, sv });
  const ws = p.step >= 0, nl = ws ? STEG[p.step] : [-0.25, 0], fl = ws ? STEG[(p.step + 2) % 4] : [0.55, 0];
  const A = c.arm, aS = [ch[0] + dx * c.r1 * 0.1, ch[1] + c.r1 * 0.4]; let aa = 0;
  if (A) aa = rad(A.ang ?? -50) + (th - rad(c.pitch)) + (p.happy ? (p.tail > 0 ? 0.6 : 0.15) : 0) + (ws ? [0.2, 0, -0.2, 0][p.step] : 0);
  tben(F, c, [hip[0] + c.leg.r0 * 0.45, hip[1]], fl, 1, C, p, drag, x);
  if (A && !lie) tarm(F, x, A, [aS[0] + 1.6 * k, aS[1]], aa + 0.12, C, 1, p, drag);
  if (drag.pre) drag.pre(F, x, C, p);
  F.part({ mjuk: true });
  F.tube(pts, C.mat(k));
  if (drag.post) drag.post(F, x, C, p);
  huvud(F, x, hd, ha, c.head, p, C, drag);
  tben(F, c, hip, nl, 0, C, p, drag, x);
  if (A) tarm(F, x, A, lie ? [aS[0], -A.r - 1] : aS, lie ? 0.2 : aa, C, 0, p, drag);
  return x;
}

/* ==================================================  fyrbenta  ====================================================== */
function fben(F, hx, hy, st, far, G, C, p, bak) {
  const hop = p.hop || 0, m = far ? C.far : C.skin, r0 = bak ? G.r0 * 1.12 : G.r0, r1 = G.r1;
  F.part({ mjuk: true, shadow: !far, line: !far });
  if (p.lie) { F.cap(hx - r1, -r1 - 0.2, hx + r0 * 1.1, -r1 - 0.2, r1 * 1.05, r1 * 0.9, m); return; }
  const dx = st[0] * G.s, fx = hx + dx, fy = -hop - st[1] * Math.max(1, G.s * 0.7), ky = lerp(hy, fy, 0.52), kx = hx + dx * 0.4 + (bak ? 1 : -1) * r1 * 0.35;
  F.cap(hx, hy, kx, ky, r0, r1 * 1.12, m); F.cap(kx, ky, fx, fy - r1 * 0.9, r1 * 1.12, r1, m);
  F.cap(fx - r1 * 0.2, fy - r1 * 0.72, fx + r1 * 0.45, fy - r1 * 0.72, r1 * 0.98, r1 * 0.9, m);
  if (!far) { const n = Math.max(1, Math.min(3, R(r1 * 0.9))); for (let i = 0; i < n; i++) F.px(fx + r1 * 1.1 - i * 2, fy - 1, C.klo); }
}
function quad(F, c, p, C, drag) {
  const lie = p.lie, hop = p.hop || 0, eat = p.eat || 0, k = c.k, bob = (p.bob || 0) * 0.8, dip = lie ? 0 : Math.max(0, eat) * (c.dip ?? Math.min(3.4 * k, c.Hf * 0.22));
  const yR = lie ? -c.r0 - 0.3 : -c.Hr - hop + bob, yF = lie ? -c.r1 - 0.3 : -c.Hf - hop + bob + dip - (p.roar ? 1.5 * k : 0);
  const hip = [-c.L / 2, yR], ch = [c.L / 2, yF], x = { c, k, hip, ch, lie, baby: c.baby, dx: 1, dy: (yF - yR) / c.L };
  const T = c.tail, ta = lie ? Math.PI + 0.03 : Math.PI - rad(T.up || 0) - (p.tail || 0) * (T.wag ?? 0.1);
  const sv = svans([hip[0] - c.r0 * 0.35, hip[1] - c.r0 * (T.at ?? 0.1)], T, ta, lie, c.r0);
  const N = c.neck, na = rad(p.icon ? Math.max(N.ang, 26) : N.ang), n0 = [ch[0] + c.r1 * (N.fx ?? 0.5), ch[1] - c.r1 * (N.fy ?? 0.25)];
  const hd = huvudmal(n0, N, c.head, [n0[0] + Math.cos(na) * N.len, n0[1] - Math.sin(na) * N.len + (p.br ? 0.8 : 0)], eat, lie);
  const ha = lie ? 0 : rad(p.icon ? Math.max(c.head.ang || 0, -9) : c.head.ang || 0) - eat * rad(c.head.eat ?? 30);
  const nm = lp(n0, hd, 0.5); if (N.len > 12 * k) { nm[0] += N.len * (eat > 0.3 ? -0.1 : 0.09); nm[1] += N.len * (eat > 0.3 ? -0.22 : 0.05); }
  const an = [0, (yR + yF) / 2 - (lie ? 0 : c.r0 * (c.rygg ?? 0)) + c.r0 * (c.buk ?? 0.12) + (p.br ? 0.3 : 0), lerp(c.r0, c.r1, 0.45) * (c.mr ?? 1.02)];
  const pts = [...sv, [hip[0], hip[1], c.r0], an, [ch[0], ch[1], c.r1], [nm[0], nm[1], N.r], [hd[0] - Math.cos(ha) * c.head.r * 0.2, hd[1], N.r1 ?? N.r * 0.85]];
  Object.assign(x, { S: kurva(pts), n0, hd, sv });
  const G = c.leg, xr = hip[0] + (G.rx ?? 0), xf = ch[0] + (G.fx ?? -c.r1 * 0.05), off = G.off ?? G.r1 * 1.3, s = (i) => (p.step >= 0 ? STEG[(p.step + i) % 4] : [0, 0]);
  const tr = hip[1] + c.r0 * 0.4, tf = ch[1] + c.r1 * 0.45;
  fben(F, xr + off, tr, s(2), 1, G, C, p, 1); fben(F, xf + off, tf, s(0), 1, G, C, p, 0);
  if (drag.pre) drag.pre(F, x, C, p);
  F.part({ mjuk: true });
  F.tube(pts, C.mat(k));
  if (drag.post) drag.post(F, x, C, p);
  fben(F, xr, tr, s(0), 0, G, C, p, 1); fben(F, xf, tf, s(2), 0, G, C, p, 0);
  huvud(F, x, hd, ha, c.head, p, C, drag);
  return x;
}

/* ==================================================  flygödlor  ===================================================== */
// flyghinna: från axeln ut till spetsen och in till höften, med fingrarna som ljusa linjer
function hinna(F, S, el, tip, rot, C, far, k) {
  const m = far ? C.far : C.dk, i1 = lp(lp(tip, rot, 0.36), S, 0.1), i2 = lp(lp(tip, rot, 0.7), S, 0.12);
  F.part({ mjuk: true, shadow: false }); F.poly([S, el, tip, i1, i2, rot], m, { l: far ? 0 : 0.3, bev: 0.25 });
  for (const q of [i1, i2]) F.line(el[0], el[1], q[0], q[1], m, -0.35);
  F.cap(S[0], S[1], el[0], el[1], 1.1 * k, 0.9 * k, far ? C.far : C.skin); F.cap(el[0], el[1], tip[0], tip[1], 0.9 * k, 0.3, far ? C.far : C.skin);
  if (!far) F.px(el[0] + 1, el[1] - 1, C.klo);
}
function flygande(F, c, p, C, drag) {
  const k = c.k, f = p.fly, W = c.wing, y = -W.alt - c.r0 - [0, 1, 0, -1][f] - (p.hop || 0), hip = [-c.L * 0.55, y + 0.8 * k], ch = [c.L * 0.45, y - 0.8 * k], x = { c, k, hip, ch, fly: 1, baby: c.baby, dx: 1, dy: 0 };
  const S = [ch[0], ch[1] - c.r1 * 0.4], rot = [hip[0] - c.r0 * 0.6, hip[1]], v = [-0.95, -0.45, 0.62, 0.05][f], sp = W.span;
  const E = (d) => [S[0] - sp * 0.12, S[1] + v * sp * 0.42 * d], Ti = (d) => [S[0] - sp * (0.62 - Math.abs(v) * 0.32), S[1] + v * sp * 0.95 * d];
  const flytt = (q, d) => [q[0] + d, q[1]], u = 2.2 * k;
  hinna(F, flytt(S, u), flytt(E(0.9), u + 1), flytt(Ti(0.88), u + 1), flytt(rot, u), C, 1, k);
  F.part({ mjuk: true }); const l = c.H * 0.7; F.cap(hip[0], hip[1] + 0.5, hip[0] - l, hip[1] + 1 + (f & 1), 0.9 * k, 0.6 * k, C.skin);
  const N = c.neck, na = rad(18), n0 = [ch[0] + c.r1 * 0.4, ch[1] - c.r1 * 0.2], hd = [n0[0] + Math.cos(na) * N.len * 0.8, n0[1] - Math.sin(na) * N.len * 0.8];
  F.part({ mjuk: true }); const pts = [[hip[0] - c.r0 * 1.1, hip[1], 0.8 * k], [hip[0], hip[1], c.r0], [ch[0], ch[1], c.r1], [...lp(n0, hd, 0.5), N.r], [...hd, N.r1 ?? N.r]]; F.tube(pts, C.mat(k));
  huvud(F, x, hd, rad(-5), c.head, p, C, drag);
  hinna(F, S, E(1), Ti(1), rot, C, 0, k);
  return x;
}
// stående: vingen ihopvikt längs kroppen, handleden i marken som ett framben
function vikt(F, x, C, p) {
  const k = x.k, W = x.c.wing, S = [x.ch[0], x.ch[1]], sp = [x.hip[0] - W.vik * 0.55 - (p.tail || 0) * 0.5, x.lie ? -2 : x.hip[1] - W.vik * 0.42], fot = [x.ch[0] + 2.4 * k + (p.step === 0 ? 1 : 0), -0.8 - (p.hop || 0)];
  if (!x.lie) { F.part({ mjuk: true }); F.cap(S[0] + 0.5, S[1] + 1, fot[0], fot[1] - 0.4, 1.1 * k, 0.7 * k, C.skin); F.px(fot[0] + 1, fot[1], C.klo); }
  F.part({ mjuk: true }); F.poly([[S[0] + k, S[1] - k], sp, [x.hip[0] - k, x.hip[1] + x.c.r0 * 0.9], [S[0], S[1] + x.c.r1]], C.dk, { l: 0.32, bev: 0.3 });
  F.line(S[0], S[1], sp[0], sp[1], C.skin, 0.8); F.line(S[0], S[1] + 1, lp(S, sp, 0.7)[0], lp(S, sp, 0.7)[1] + 1.5, C.dk, -0.3);
}

/* ==================================================  havsödlor  ===================================================== */
// Lagunen (rapport 2, r2s5): kroppen ligger lågt och har fyra fenor. I vattnet ritar motorn bara det som är ovanför
// ytan (sink i DINO_META), så att ryggen, halsen och huvudet syns. På land ligger den på magen.
function fena(F, rt, len, a, w, m, far) {
  const mid = [rt[0] + Math.cos(a) * len * 0.5, Math.min(-1.2, rt[1] - Math.sin(a) * len * 0.42)], tip = [rt[0] + Math.cos(a) * len, Math.min(-0.9, rt[1] - Math.sin(a) * len)];
  F.part({ mjuk: true, shadow: !far, line: !far }); F.tube([[...rt, w], [...mid, w * 0.95], [...tip, Math.max(0.5, w * 0.35)]], () => m);
}
function simmare(F, c, p, C, drag) {
  const k = c.k, lie = p.lie, eat = p.eat || 0, hop = (p.hop || 0) * (c.jump ?? 1), th = rad(hop * 2.4 - eat * 6), y = -Math.max(c.H, c.r0 + 0.5) - hop - (p.bob || 0) * 0.5;
  const dx = Math.cos(th), dy = -Math.sin(th), hip = [-dx * c.L * 0.5, y - dy * c.L * 0.5], ch = [dx * c.L * 0.5, y + dy * c.L * 0.5], x = { c, k, hip, ch, lie, swim: 1, baby: c.baby, dx, dy };
  const sw = p.step >= 0 ? [0.5, 0.15, -0.4, 0.15][p.step] : p.jump ? -0.6 : (p.br ? 0.2 : 0), Fl = c.fl, fr = [ch[0] - c.r1 * 0.3, ch[1] + c.r1 * 0.55], rr = [hip[0] + c.r0 * 0.1, hip[1] + c.r0 * 0.5], fa = rad(-152) + sw, ra = rad(-158) - sw * 0.8;
  fena(F, [fr[0] + 2 * k, fr[1] - 0.6], Fl.f, fa + 0.3, Fl.w, C.far, 1); fena(F, [rr[0] + 2 * k, rr[1] - 0.6], Fl.r, ra + 0.3, Fl.w * 0.85, C.far, 1);
  const T = c.tail, sv = svans([hip[0] - c.r0 * 0.2, hip[1]], T, lie ? Math.PI + 0.03 : Math.PI - rad(T.up || 0) - (p.tail || 0) * (T.wag ?? 0.1) + th * 0.6, lie, c.r0);
  const N = c.neck, na = rad(N.ang) + th * 0.5, n0 = [ch[0] + c.r1 * 0.1, ch[1] - c.r1 * 0.2], hd = huvudmal(n0, N, c.head, [n0[0] + Math.cos(na) * N.len, n0[1] - Math.sin(na) * N.len + (p.br ? 0.8 : 0)], eat, lie);
  const ha = lie ? 0 : rad(c.head.ang || 0) - eat * rad(c.head.eat ?? 30) + th * 0.5, nm = lp(n0, hd, 0.5); if (N.len > 8 * k) nm[0] += N.len * 0.1;
  const pts = [...sv, [...hip, c.r0], [(hip[0] + ch[0]) / 2, (hip[1] + ch[1]) / 2 - c.r0 * 0.08, Math.max(c.r0, c.r1) * 1.04], [...ch, c.r1], [nm[0], nm[1], N.r], [hd[0] - c.head.r * 0.2, hd[1], N.r1 ?? N.r * 0.9]];
  Object.assign(x, { S: kurva(pts), n0, hd, sv });
  if (drag.pre) drag.pre(F, x, C, p);
  F.part({ mjuk: true }); F.tube(pts, C.mat(k));
  if (drag.post) drag.post(F, x, C, p);
  huvud(F, x, hd, ha, c.head, p, C, drag);
  fena(F, fr, Fl.f, fa, Fl.w, C.skin); fena(F, rr, Fl.r, ra, Fl.w * 0.85, C.skin);
  return x;
}

/* ===========================================  artens egna drag (body i data.js)  ===================================== */
// punkt på ryggen: x-läget t räknat från svansspetsen (0) till nacken (1) längs hela kurvan
function rygg(x, t, in0 = 0.8) { const S = x.S, q = S[Math.max(0, Math.min(S.length - 1, R(t * (S.length - 1))))], r = q[2] - in0; return { q: [q[0] + q[4] * r, q[1] - q[3] * r], n: [q[4], -q[3]], r: q[2] }; }
// kurvans läge för en punkt i kroppen (0 höft, 1 bröst)
function tAv(x, pt) { let b = 1e9, k = 0; x.S.forEach((q, i) => { const d = (q[0] - pt[0]) ** 2 + (q[1] - pt[1]) ** 2; if (d < b) { b = d; k = i; } }); return k / (x.S.length - 1); }
const spets = (F, a, b, r, m, dl = 0) => F.cap(a[0], a[1], b[0], b[1], r, 0.2, m, { dl });
// fjäder/tofs: smala blad från en punkt
function fjadrar(F, rot, lista, m, w = 1) { lista.forEach(([dx, dy], i) => { F.part({ mjuk: true, shadow: false }); F.tube([[rot[0], rot[1], w * 0.7], [rot[0] + dx * 0.55, rot[1] + dy * 0.5, w], [rot[0] + dx, rot[1] + dy, 0.35]], () => m, { dl: i % 2 ? -0.25 : 0.1 }); }); }
const krage = (F, x, C, o) => {   // hornkragen bakom huvudet
  const f = x.baby ? o.f * 0.72 : o.f, q = x.hl(o.a, o.b), rx = x.hr * f, ry = x.hr * f * o.h, rot = -x.ha + 0.35;
  F.part(); F.ell(q[0], q[1], rx, ry, o.R(C), { rot, flat: 0.35 }); F.ell(q[0] + x.hr * 0.12, q[1] + x.hr * 0.1, rx * 0.66, ry * 0.7, o.I(C), { rot, flat: 0.5, dl: -0.12 });
  if (!x.baby && o.tagg) for (let i = 0; i < o.tagg; i++) { const a = rad(72 + i * (196 / (o.tagg - 1))) - rot, e = [q[0] + Math.cos(a) * rx * 1.02, q[1] - Math.sin(a) * ry * 1.02]; F.ell(e[0], e[1], x.hr * 0.16, x.hr * 0.16, C.horn); }
};
const DRAG = {
  tiny_biped: {},
  beak_small: {
    pre(F, x, C) { const k = x.k; for (let i = 0; i < 6; i++) { const g = rygg(x, 0.06 + i * 0.055), h = (3.4 + (i % 2)) * k; F.part({ shadow: false, line: false }); spets(F, g.q, [g.q[0] - h * 0.55, g.q[1] - h], 0.5 * k, C.de, i % 2 ? -0.2 : 0.2); } },
    headPost(F, x, C) { const a = x.hl(-0.35, -0.55), b = x.hl(-1, -1.05); F.part({ shadow: false }); spets(F, a, b, x.hr * 0.24, C.horn); },
  },
  ostrich: {
    pre(F, x, C) { const e = x.sv[0], k = x.k; fjadrar(F, x.sv[2], [[-7 * k, -4.4 * k], [-8.4 * k, -1.4 * k], [-7.4 * k, 1.6 * k]], C.de, 1.5 * k); },
    vinge(F, x, C, a, e, h, far) { const k = x.k, m = far ? C.farDet : C.de; fjadrar(F, lp(a, e, 0.4), [[-4.6 * k, 4.4 * k], [-2.6 * k, 5.8 * k], [-0.4 * k, 5.6 * k]], m, 1.3 * k); },
    head(F, x, C) { fjadrar(F, x.hl(-0.4, 0.6), [[-3.6 * x.k, -1.6 * x.k], [-2.4 * x.k, -3.2 * x.k]], C.de, 0.7 * x.k); },
  },
  raptor: {
    pre(F, x, C) { const k = x.k; fjadrar(F, x.sv[1], [[-6 * k, -3.6 * k], [-7.6 * k, -1 * k], [-6.4 * k, 1.8 * k]], C.de, 1.4 * k); },
    vinge(F, x, C, a, e, h, far) { const k = x.k, m = far ? C.farDet : C.de; fjadrar(F, lp(a, e, 0.5), [[-3.6 * k, 4 * k], [-1.2 * k, 5 * k]], m, 1.2 * k); fjadrar(F, lp(e, h, 0.4), [[-1.4 * k, 4 * k]], m, 1 * k); },
    head(F, x, C) { const k = x.k; fjadrar(F, x.hl(-0.5, 0.5), [[-5 * k, -0.6 * k], [-4.6 * k, -2.8 * k], [-2.8 * k, -4 * k]], C.de, 0.9 * k); },
    fot(F, x, C, p, q) { if (!x.baby) { F.px(q[0] - 1, q[1] - 2, C.klo); F.px(q[0], q[1] - 3, C.klo); } },
  },
  dome: {
    headPost(F, x, C) { const f = x.baby ? 0.75 : 1, q = x.hl(0.08, 0.62), r = x.hr; F.part(); F.ell(q[0], q[1], r * 0.86, r * (0.45 + 0.34 * f), C.de); if (!x.baby) for (const [a, b] of [[-0.95, 0.42], [-1.02, -0.02], [-0.72, 0.8]]) { const e = x.hl(a, b); F.ell(e[0], e[1], r * 0.17, r * 0.17, C.horn); } const n = x.hp(x.h.len * 0.75, x.h.r1 * 0.95); F.px(n[0], n[1], C.klo); F.px(n[0] + 1, n[1] + 1, C.klo); },
  },
  duckbill: {
    head(F, x, C) { const f = x.baby ? 0.5 : 1, a = x.hl(0.1, 0.55), b = x.hl(-1.2 * f, 1.25 * f + 0.2), c = x.hl(-2.9 * f, 1.75 * f + 0.1); F.part(); F.tube([[...a, x.hr * 0.5], [...b, x.hr * 0.46], [...c, x.hr * 0.3]], (u, v) => (v > 0.15 ? C.de : [C.de, 0.15])); },
  },
  crest_biped: {
    head(F, x, C) { const f = x.baby ? 0.62 : 1, q = x.hl(0.75, 0.85); F.part(); F.ell(q[0] + x.hr * 0.3, q[1] - 0.4, x.hr * 1.02 * f, x.hr * 0.86 * f, C.farDet, { flat: 0.4 }); },
    headPost(F, x, C) { const f = x.baby ? 0.62 : 1, a = x.hl(-0.35, 0.72), b = x.hl(1.55 * f + 0.2, 0.7), m = x.hl(0.42, 1.75 * f), m2 = x.hl(-0.3, 1.5 * f); F.part(); F.poly([a, m2, m, x.hl(1.2 * f, 1.3 * f), b], C.de, { l: 0.4, bev: 0.35 }); F.line(...lp(a, b, 0.4), ...lp(m2, m, 0.6), C.de, -0.2); },
  },
  big_biped: {
    headPost(F, x, C) { const r = x.hr, f = x.baby ? 0.5 : 1; F.part({ shadow: false }); const a = x.hl(0.5, 0.72); F.poly([x.hl(0.05, 0.7), [a[0] - r * 0.05, a[1] - r * 0.62 * f], x.hl(0.95, 0.62)], C.de, { l: 0.4 }); if (f === 1) { F.line(...x.hl(1.05, 0.72), ...x.hl(1.9, 0.5), C.de, 0.3); } },
  },
  rex: {
    post(F, x, C) { if (x.baby) return; for (let i = 0; i < 9; i++) { const g = rygg(x, 0.3 + i * 0.065, 0.2); F.px(g.q[0], g.q[1] - 0.4, C.dk[3]); } },
    headPost(F, x, C) { if (x.baby) return; for (const a of [1.15, 1.5, 1.85]) { const q = x.hl(a, 0.78 - (a - 1.15) * 0.2); F.px(q[0], q[1], C.dk[1]); F.px(q[0] + 1, q[1] + 1, C.dk[3]); } },
  },
  sail: {
    pre(F, x, C) { const k = x.k, a = tAv(x, x.hip) - 0.09, b = tAv(x, x.ch) + 0.03, H = 16 * k * (x.baby ? 1.25 : 1), top = [], bot = [], n = 14;
      for (let i = 0; i <= n; i++) { const t = i / n, g = rygg(x, lerp(a, b, t), 1.5), h = H * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.05)) ** 0.62 * (1 + (i % 2 ? 0.05 : -0.03)); bot.push(g.q); top.push([g.q[0] + g.n[0] * h - 0.6 * k, g.q[1] + g.n[1] * h]); }
      F.part({ shadow: false }); F.poly([...top, ...bot.slice().reverse()], C.de, { l: 0.32, bev: 0.35 });
      for (let i = 1; i < n; i += 2) F.line(bot[i][0], bot[i][1], lp(bot[i], top[i], 0.93)[0], lp(bot[i], top[i], 0.93)[1], C.de, -0.28);
      if (!x.baby) for (let i = 2; i < n - 1; i += 2) { const q = lp(bot[i], top[i], 0.62); F.ell(q[0], q[1], 1.1 * k, 1.7 * k, C.be, { flat: 0.7 }); } },
  },
  claws: {
    pre(F, x, C) { fjadrar(F, x.sv[2], [[-7 * x.k, -3 * x.k], [-7.6 * x.k, 0.4 * x.k], [-5.6 * x.k, 3 * x.k]], C.dk, 1.8 * x.k); },
    head(F, x, C) { const k = x.k; fjadrar(F, x.hl(-0.4, 0.6), [[-4.4 * k, -0.4 * k], [-3.8 * k, -2.6 * k], [-2 * k, -3.8 * k]], C.de, 0.9 * k); },
    post(F, x, C) { const k = x.k; if (x.baby) return; for (let i = 0; i < 5; i++) { const g = rygg(x, 0.44 + i * 0.075, 0); fjadrar(F, g.q, [[-2.4 * k, 1 * k]], C.dk, 0.8 * k); } },
    hand(F, x, C, p, h, far) { const k = x.k, m = far ? C.farDet : C.de; if (x.lie) { F.cap(h[0], h[1], h[0] + 6 * k, h[1], 0.7 * k, 0.3, m); return; } for (const [d, l] of [[-2, 7.4], [1.2, 7.6], [4.6, 6.2]]) { const e = [h[0] + (d + 2.6) * k, Math.min(-1, h[1] + l * k)]; F.part({ shadow: false }); F.tube([[h[0] + d * 0.4 * k, h[1], 0.7 * k], [h[0] + (d + 1.9) * k, h[1] + l * 0.4 * k, 0.6 * k], [...e, 0.3]], () => m); } },
  },
  frill_quad: {
    head(F, x, C) { krage(F, x, C, { a: -0.7, b: 0.62, f: 1.22, h: 1.3, R: (c) => c.skin, I: (c) => c.de, tagg: 0 }); },
    headPost(F, x, C) { const a = x.hl(-0.3, -0.5), b = x.hl(-0.95, -0.95); F.part({ shadow: false }); spets(F, a, b, x.hr * 0.24, C.horn); },
  },
  horns: {
    head(F, x, C) { krage(F, x, C, { a: -0.7, b: 0.62, f: 1.42, h: 1.32, R: (c) => c.skin, I: (c) => c.be, tagg: 7 });
      const f = x.baby ? 0.35 : 1, a = x.hl(0.35, 0.6), b = x.hl(0.35 + 1.5 * f + 0.3, 0.7 + 1.15 * f); F.part(); F.tube([[a[0] + x.hr * 0.42, a[1], x.hr * 0.27], [...lp([a[0] + x.hr * 0.42, a[1]], b, 0.5), x.hr * 0.2], [b[0] + x.hr * 0.3, b[1] + 0.6, 0.35]], () => C.horn, { dl: -0.4 }); },
    headPost(F, x, C) { const f = x.baby ? 0.35 : 1, r = x.hr, a = x.hl(0.05, 0.62), b = x.hl(0.05 + 0.9 * f, 0.62 + 0.75 * f), c = x.hl(0.05 + 1.85 * f + 0.1, 0.7 + 1.35 * f); F.part(); F.tube([[...a, r * 0.3], [...b, r * 0.22], [...c, 0.35]], () => C.horn);
      const n = x.hp(x.h.len * 0.72, x.h.r1 * 0.75), m = x.hp(x.h.len * 0.72 + r * 0.35 * f, x.h.r1 * 0.75 + r * 0.8 * f); F.part(); spets(F, n, m, r * 0.22, C.horn); },
  },
  plates: {
    pre(F, x, C) { const k = x.k, a = 0.17, b = tAv(x, x.ch) + 0.1, hs = [2.6, 4, 5.8, 7.4, 8.4, 7.8, 6.2, 4.6, 3], n = hs.length;
      const platta = (t, h, m) => { const g = rygg(x, t, 1.2), w = h * 0.5, nx = g.n[0], ny = g.n[1], P = (s, u) => [g.q[0] - ny * s + nx * u, g.q[1] + nx * s + ny * u]; F.part({ shadow: false }); F.poly([P(-w * 0.45, -1), P(-w, h * 0.5), P(-w * 0.15, h), P(w * 0.25, h * 0.94), P(w, h * 0.45), P(w * 0.45, -1)], m, { l: 0.34, bev: 0.4 }); };
      for (let i = 0; i < n - 1; i++) platta(lerp(a, b, (i + 0.5) / (n - 1)), hs[i] * 0.92 * k, C.farDet); for (let i = 0; i < n; i++) platta(lerp(a, b, i / (n - 1)), hs[i] * k, C.de);
      for (const t of [0.015, 0.075]) { const g = rygg(x, t); for (const d of [-2.6, 0.2]) { F.part({ shadow: false }); spets(F, g.q, [g.q[0] + d * k, g.q[1] - 5 * k], 0.8 * k, C.horn, d > 0 ? -0.25 : 0.1); } } },
  },
  armor: {
    pre(F, x, C) { const e = x.sv[0], k = x.k, r = 3.4 * k; F.part(); F.ell(e[0] - r * 0.2, Math.min(e[1], -r - 0.6), r * 1.15, r * 0.95, C.horn); F.ell(e[0] + r * 0.5, Math.min(e[1], -r - 0.6) - r * 0.2, r * 0.7, r * 0.7, C.horn); },
    post(F, x, C) { const k = x.k, n = x.baby ? 4 : 6, a = 0.24, b = tAv(x, x.ch) + 0.06; for (const [rad0, s, o] of [[-0.62, 1, 0], [-0.18, 1.1, 0.5]]) for (let i = 0; i < n; i++) { const t = lerp(a, b, (i + o) / n), S = x.S[R(t * (x.S.length - 1))], q = [S[0] - S[4] * S[2] * rad0, S[1] + S[3] * S[2] * rad0], r = Math.max(1, (0.8 + S[2] * 0.14) * k * s); F.part({ mjuk: true, shadow: false }); F.ell(q[0], q[1], r, r * 0.8, C.de, { dl: 0.12 }); }
      if (x.lie) return; for (let i = 0; i < (x.baby ? 3 : 6); i++) { const t = lerp(a + 0.05, b + 0.02, i / (x.baby ? 3 : 6)), S = x.S[R(t * (x.S.length - 1))], q = [S[0], S[1] + S[2] * 0.34]; F.part({ shadow: false }); spets(F, q, [q[0] - 1.6 * k, q[1] + 2.8 * k], 1.05 * k, C.horn); } },
    headPost(F, x, C) { for (const [a, b, c, d] of [[-0.55, 0.62, -1.3, 1.25], [-0.6, -0.4, -1.35, -0.75]]) { F.part({ shadow: false }); spets(F, x.hl(a, b), x.hl(c, d), x.hr * 0.3, C.horn); } },
  },
  longneck: {
    headPost(F, x, C) { const q = x.hl(0.2, 0.78); F.part({ mjuk: true, shadow: false, line: false }); F.ell(q[0], q[1], x.hr * 0.6, x.hr * 0.45, C.skin); },
  },
  flyer: {
    head(F, x, C) { const f = x.baby ? 0.5 : 1; F.part(); F.tube([[...x.hl(0.2, 0.4), x.hr * 0.55], [...x.hl(-1.5 * f, 0.95 * f + 0.2), x.hr * 0.46], [...x.hl(-3.5 * f, 1.35 * f), 0.4]], () => C.de); },
    post(F, x, C, p) { vikt(F, x, C, p); },
  },
  giant_flyer: {
    head(F, x, C) { const f = x.baby ? 0.6 : 1; F.part(); F.poly([x.hl(-1, 0.4), x.hl(-0.9, 1.5 * f + 0.3), x.hl(0.4, 1.75 * f), x.hl(1.7, 0.5)], C.de, { l: 0.36 }); },
    post(F, x, C, p) { vikt(F, x, C, p); },
  },
  fish_swim: {
    pre(F, x, C) { const k = x.k, g = rygg(x, 0.56, 1), e = x.sv[0]; F.part(); F.poly([[g.q[0] - 3.6 * k, g.q[1] + 1], [g.q[0] - 3.2 * k, g.q[1] - 5.8 * k], [g.q[0] - 0.6 * k, g.q[1] - 4 * k], [g.q[0] + 2.6 * k, g.q[1] + 1]], C.dk, { l: 0.4 });
      F.part(); F.poly([[e[0] + 2.4 * k, e[1] - 1], [e[0] - 3.8 * k, e[1] - 6.4 * k], [e[0] - 1.6 * k, e[1]], [e[0] - 3.4 * k, Math.min(-0.5, e[1] + 4.6 * k)], [e[0] + 2.4 * k, e[1] + 1]], C.dk, { l: 0.4 }); },
  },
  neck_swim: {},
  croc_swim: {
    pre(F, x, C) { const k = x.k, e = x.sv[0], a = x.sv[2]; for (let i = 0; i < 9; i++) { const g = rygg(x, 0.2 + i * 0.075, 0.8), h = (2.6 - Math.abs(i - 4) * 0.2) * k; F.part({ shadow: false }); spets(F, [g.q[0] + 1 * k, g.q[1]], [g.q[0] + g.n[0] * h - 1.4 * k, g.q[1] + g.n[1] * h], 1.2 * k, C.de, i % 2 ? -0.2 : 0.1); }
      F.part(); F.poly([[a[0], a[1] - 1], [e[0] - 4 * k, e[1] - 4.6 * k], [e[0] - 1.8 * k, e[1]], [e[0] - 4.4 * k, Math.min(-0.5, e[1] + 3.6 * k)], [a[0], a[1] + 1]], C.dk, { l: 0.35 }); },
  },
};

/* ==================================================  artens mått  =================================================== */
// b = tvåbent, q = fyrbent, f = flygödla, s = havsödla. H = höftens mitt över marken, L = höft → bröst, r0/r1 = höft/bröst.
const T = {
  tiny_biped: { kind: 'b', sk: 6, c: { H: 8.4, L: 5.6, r0: 3, r1: 2.5, pitch: 14, eatP: -26, tail: { len: 11, up: 12, curl: 3 }, neck: { len: 5, r: 1.5, r1: 1.4, ang: 62, s: 0.2 },
    head: { r: 2.5, len: 4.4, r1: 1.2, ang: -6 }, leg: { r0: 2.1, r1: 0.7, fot: 2, s: 2 }, arm: { len: 3, r: 0.55, ang: -45 } } },
  beak_small: { kind: 'b', sk: 7, c: { H: 7, L: 6.4, r0: 4, r1: 3.4, pitch: 14, eatP: -26, tail: { len: 10, up: 6, curl: 2 }, neck: { len: 3.6, r: 2.7, r1: 2.6, ang: 48 },
    head: { r: 3.5, len: 4, r1: 1.7, ang: -10, drop: 0.2, nabb: 0.34, ex: 0.05 }, leg: { r0: 2.7, r1: 0.95, fot: 2, s: 2 }, arm: { len: 3.6, r: 0.7, ang: -60 } } },
  ostrich: { kind: 'b', sk: 9, c: { H: 14, L: 8, r0: 4.4, r1: 3.6, pitch: 8, eatP: -20, tail: { len: 10, up: 12, curl: 2 }, neck: { len: 11, r: 1.7, r1: 1.5, ang: 70, str: 1.3, s: 0.18 },
    head: { r: 2.7, len: 4.8, r1: 1.2, ang: -6, nabb: 0.4 }, leg: { r0: 3, r1: 0.9, fot: 2.6, s: 3 }, arm: { len: 4, r: 0.7, ang: -75 } } },
  raptor: { kind: 'b', sk: 10, c: { H: 11.4, L: 8.8, r0: 4.2, r1: 3.6, pitch: 9, eatP: -24, tail: { len: 15, up: 9, curl: 1.5, wag: 0.08 }, neck: { len: 6.4, r: 2.3, r1: 2.1, ang: 56, s: 0.2 },
    head: { r: 3.2, len: 7, r1: 1.6, ang: -6, tand: 2, bryn: 0 }, leg: { r0: 3.1, r1: 1, fot: 3, s: 3 }, arm: { len: 5, r: 0.8, ang: -35 } } },
  dome: { kind: 'b', sk: 9, c: { H: 10.6, L: 8.2, r0: 4.6, r1: 3.9, pitch: 16, eatP: -28, tail: { len: 12.5, up: 4, curl: 2 }, neck: { len: 4.8, r: 2.6, r1: 2.5, ang: 58 },
    head: { r: 3.7, len: 4.8, r1: 1.9, ang: -14, drop: 0.12, ey: 0.1 }, leg: { r0: 3.2, r1: 1.1, fot: 3, s: 3 }, arm: { len: 4, r: 0.8, ang: -60 } } },
  duckbill: { kind: 'b', sk: 15, c: { H: 14.4, L: 13.5, r0: 7, r1: 5.4, pitch: 7, eatP: -16, buk: 0.16, tail: { len: 18, up: 4, curl: 1.4 }, neck: { len: 9, r: 3, r1: 2.8, ang: 56, s: 0.2 },
    head: { r: 3.9, len: 8, r1: 2.3, ang: -12, drop: 0.12, nabb: 0.24 }, leg: { r0: 4.6, r1: 1.7, fot: 3, s: 3 }, arm: { len: 11, r: 1.3, ang: -82 } } },
  crest_biped: { kind: 'b', sk: 13, c: { H: 15, L: 11.6, r0: 5.4, r1: 4.6, pitch: 11, eatP: -24, tail: { len: 18, up: 7, curl: 1.4 }, neck: { len: 8, r: 2.8, r1: 2.7, ang: 54, s: 0.2 },
    head: { r: 3.8, len: 8.4, r1: 2, ang: -7, tand: 2, ex: 0.1, ey: 0.2 }, leg: { r0: 4, r1: 1.3, fot: 3.6, s: 3 }, arm: { len: 5, r: 1, ang: -50 } } },
  big_biped: { kind: 'b', sk: 17, c: { H: 18, L: 14.6, r0: 7.2, r1: 6.2, pitch: 11, eatP: -22, tail: { len: 22, up: 6, curl: 1.2 }, neck: { len: 7, r: 4.4, r1: 4.2, ang: 48 },
    head: { r: 5.2, len: 11, r1: 3.2, ang: -7, tand: 2, bryn: 1 }, leg: { r0: 5.4, r1: 1.9, fot: 4.6, s: 4 }, arm: { len: 6, r: 1.2, ang: -48 } } },
  rex: { kind: 'b', sk: 20, c: { H: 21, L: 16, r0: 9, r1: 8, pitch: 13, eatP: -20, tail: { len: 25, up: 5, curl: 1.1, wag: 0.08 }, neck: { len: 7.4, r: 6.4, r1: 6, ang: 46 },
    head: { r: 7.2, len: 14, r1: 4.7, ang: -6, jaw: 0.66, tand: 2, bryn: 1, ex: 0.12, ey: 0.36 }, leg: { r0: 6.8, r1: 2.5, fot: 5.4, s: 4 }, arm: { len: 5, r: 1.1, ang: -35 } } },
  sail: { kind: 'b', sk: 20, c: { H: 17.6, L: 18, r0: 7.6, r1: 6.4, pitch: 5, eatP: -16, tail: { len: 25, up: 4, curl: 1, wag: 0.08 }, neck: { len: 9.4, r: 4, r1: 3.6, ang: 38 },
    head: { r: 4.5, len: 14.5, r1: 2.1, ang: -9, tand: 2, bryn: 1, jaw: 0.6 }, leg: { r0: 5.6, r1: 2, fot: 4.6, s: 4 }, arm: { len: 7.4, r: 1.3, ang: -58 } } },
  claws: { kind: 'b', sk: 13, c: { H: 15, L: 12.4, r0: 7.6, r1: 5.2, pitch: 40, eatP: -36, buk: 0.3, tail: { len: 11, up: -8, curl: -3 }, neck: { len: 12, r: 2.4, r1: 2.1, ang: 72, s: 0.2 },
    head: { r: 3.2, len: 5.4, r1: 1.5, ang: -8, nabb: 0.36 }, leg: { r0: 4.8, r1: 1.7, fot: 3.4, s: 3 }, arm: { len: 9, r: 1.4, ang: -34 } } },
  frill_quad: { kind: 'q', sk: 11, c: { Hr: 9.6, Hf: 8.8, L: 9.4, r0: 5, r1: 4.5, tail: { len: 9, up: -12, curl: -3 }, neck: { len: 3.4, r: 3.4, ang: 14 },
    head: { r: 4, len: 5.8, r1: 1.9, ang: -18, drop: 0.12, nabb: 0.36 }, leg: { r0: 2.2, r1: 1.4, s: 2 } } },
  plates: { kind: 'q', sk: 17, c: { Hr: 15, Hf: 10, L: 15, r0: 7.6, r1: 5.4, rygg: 0.1, tail: { len: 19, up: -6, curl: -2, tj: 0.62 }, neck: { len: 7, r: 2.9, r1: 2.6, ang: -14, fy: -0.05 },
    head: { r: 3, len: 5.4, r1: 1.6, ang: -14 }, leg: { r0: 3.6, r1: 2, s: 3 } } },
  armor: { kind: 'q', sk: 18, c: { Hr: 9.4, Hf: 9, L: 14.5, r0: 6.8, r1: 6, rygg: 0.06, tail: { len: 15, up: -2, curl: -0.4, tj: 0.5, r1: 1.4 }, neck: { len: 4, r: 3.8, ang: 0, fy: 0 },
    head: { r: 4, len: 5, r1: 2.5, ang: -12, nabb: 0.26 }, leg: { r0: 3, r1: 2, s: 2 } } },
  horns: { kind: 'q', sk: 20, c: { Hr: 16, Hf: 15, L: 15.5, r0: 9, r1: 8.4, tail: { len: 14, up: -20, curl: -4 }, neck: { len: 5, r: 6, ang: 4, fy: 0.05 },
    head: { r: 5.8, len: 9.6, r1: 2.7, ang: -20, drop: 0.12, nabb: 0.26, ex: 0.3, ey: 0.2 }, leg: { r0: 4.4, r1: 2.7, s: 3 } } },
  longneck: { kind: 'q', sk: 22, c: { Hr: 20, Hf: 23, L: 17, r0: 8.8, r1: 9, dip: 0, tail: { len: 25, up: -20, curl: -3.4, tj: 0.62 }, neck: { len: 34, r: 3.8, r1: 2.8, ang: 66, fx: 0.4, fy: 0.5, str: 1 },
    head: { r: 3.8, len: 6, r1: 2.6, ang: -8, eat: 50 }, leg: { r0: 4.6, r1: 2.8, s: 3 } } },
  flyer: { kind: 'f', sk: 7, c: { H: 5.4, L: 5.6, r0: 3, r1: 2.7, pitch: 38, eatP: -32, tail: { len: 3, up: -20, tj: 0.5 }, neck: { len: 5.6, r: 1.6, r1: 1.5, ang: 66 },
    head: { r: 2.6, len: 9.4, r1: 0.8, ang: -8, jaw: 0.8, nabb: 0.55, linje: false }, leg: { r0: 1.7, r1: 0.7, fot: 2, s: 2 }, wing: { span: 22, alt: 9, vik: 12 } } },
  giant_flyer: { kind: 'f', sk: 11, c: { H: 10.5, L: 9, r0: 4.8, r1: 4.2, pitch: 40, eatP: -36, tail: { len: 3.4, up: -20, tj: 0.5 }, neck: { len: 16, r: 2.2, r1: 2, ang: 76, str: 1.1 },
    head: { r: 3.5, len: 16.5, r1: 0.9, ang: -11, jaw: 0.8, nabb: 0.6, linje: false }, leg: { r0: 2.8, r1: 1, fot: 3, s: 3 }, wing: { span: 32, alt: 14, vik: 20 } } },
  // havsödlorna: H = kroppens mitt över marken, fl = fenornas längd (f fram, r bak) och bredd, jump = hopphöjd
  fish_swim: { kind: 's', sk: 12, c: { H: 5.4, L: 12, r0: 4.2, r1: 4.6, tail: { len: 10, r1: 1.3, up: -3, curl: -1, wag: 0.12, tj: 0.75 }, neck: { len: 3, r: 4.2, r1: 3.8, ang: 10 },
    head: { r: 3.8, len: 9.4, r1: 0.95, ang: -4, jaw: 0.8, oga: 3 }, fl: { f: 6, r: 4, w: 1.5 }, jump: 1.1 } },
  neck_swim: { kind: 's', sk: 16, c: { H: 7, L: 14, r0: 6, r1: 5.6, tail: { len: 9, r1: 0.7, up: -2, curl: -0.6, tj: 0.6 }, neck: { len: 22, r: 2.5, r1: 2.1, ang: 58, str: 1.1 },
    head: { r: 3.1, len: 5.6, r1: 1.4, ang: -9, tand: 2 }, fl: { f: 11, r: 9, w: 2.2 }, jump: 1.2 } },
  croc_swim: { kind: 's', sk: 24, c: { H: 8.4, L: 22, r0: 7.6, r1: 7.6, tail: { len: 20, r1: 1.7, up: -2, curl: -0.3, wag: 0.07, tj: 0.8 }, neck: { len: 5, r: 6.4, r1: 5.8, ang: 16 },
    head: { r: 6, len: 16, r1: 2.9, ang: -3, jaw: 0.66, tand: 2, bryn: 1, ey: 0.4 }, fl: { f: 10, r: 8, w: 2.6 }, jump: 1.3 } },
};
const INTESKALA = new Set(['pitch', 'eatP', 'ang', 'up', 'curl', 'eat', 'wag', 'open', 'jaw', 'tand', 'bryn', 'str', 'at', 'fy', 'fx', 'drop', 'nabb', 'ex', 'ey', 'oga', 's0', 'panna', 'mid', 'tj', 'buk', 'rygg', 'mr', 'linje', 'jump']);
function skala(c, k, neck) { const o = {}; for (const key in c) { const v = c[key]; o[key] = typeof v === 'number' ? (INTESKALA.has(key) || (neck && key === 's') ? v : v * k) : v && typeof v === 'object' ? skala(v, k, key === 'neck') : v; } return o; }
function matt(body, baby, ks) {
  return cached('dino-matt|' + body + '|' + (baby ? 1 : 0) + '|' + (ks || 0), () => {
    const a = T[body].c, m = ks || 1;
    if (!baby) { const c = skala(a, m); c.k = m; c.sk = T[body].sk * m; return c; }
    const s = m * 0.56, c = skala(a, s), h = c.head, ah = a.head; c.k = s; c.baby = 1;
    h.r = Math.max(2.9 * m, ah.r * 0.8 * m); h.len = Math.max(h.r * 1.02, ah.len * 0.5 * m); h.r1 = Math.max(1.2 * m, ah.r1 * 0.78 * m); h.tand = 0; h.bryn = 0; h.oga = h.r < 3.4 ? 2 : 3; h.ex = 0.1; h.ey = 0.2; if (ah.nabb) h.nabb = Math.min(0.4, ah.nabb);
    c.neck.len = Math.max(h.r * 0.7, a.neck.len * 0.38 * m); c.neck.r = Math.max(c.neck.r, h.r * 0.6); c.neck.r1 = Math.max(c.neck.r1 || 0, h.r * 0.55);
    c.r0 = Math.max(2.3 * m, a.r0 * 0.6 * m); c.r1 = Math.max(2 * m, a.r1 * 0.6 * m); c.L = a.L * 0.5 * m; c.tail.len = a.tail.len * 0.42 * m;
    const ben = Math.max(1.8 * m, ((a.H ?? a.Hr) - a.r0) * 0.42 * m);
    if (a.H != null) c.H = T[body].kind === 's' ? a.H * 0.6 * m : c.r0 + ben; if (a.Hr != null) { c.Hr = c.r0 + ben; c.Hf = c.r1 + Math.max(1.8 * m, (a.Hf - a.r1) * 0.42 * m); }
    c.leg && (c.leg.r0 = Math.max(1.5 * m, a.leg.r0 * 0.58 * m), c.leg.r1 = Math.max(0.8 * m, a.leg.r1 * 0.62 * m), c.leg.fot = Math.max(1.2 * m, (a.leg.fot || 0) * 0.5 * m), c.leg.s = Math.max(1.2, a.leg.s * 0.6) * m);
    if (c.wing) { c.wing.span = a.wing.span * 0.5 * m; c.wing.vik = a.wing.vik * 0.5 * m; c.wing.alt = Math.max(4, a.wing.alt * 0.6) * m; }
    c.sk = Math.max(5, T[body].sk * 0.6) * m;
    return c; });
}
const kroppAv = (art) => (T[SPECIES[art].body] ? SPECIES[art].body : 'tiny_biped');
function ritaDino(F, art, baby, p, mut, ks) {
  const body = kroppAv(art), t = T[body], c = matt(body, baby, ks), C = farger(SPECIES[art].col, mut, body), d = DRAG[body] || {};
  if (t.kind === 'q') return quad(F, c, p, C, d);
  if (t.kind === 's') return simmare(F, c, p, C, d);
  if (t.kind === 'f' && p.fly >= 0) return flygande(F, c, p, C, d);
  return biped(F, c, p, C, d);
}

/* ===================================================  mått och bilder  ============================================== */
const pose = (art, a, f) => { const k = T[kroppAv(art)].kind; return poseOf(a, f, k === 'f', k === 's'); };
function mat(art, baby) {
  const M = Matare(); for (const a in ANIMS) for (let f = 0; f < ANIMS[a]; f++) ritaDino(M, art, baby, pose(art, a, f), null);
  const b = M.b, half = Math.ceil(Math.max(-b.x0, b.x1)) + 3, footY = Math.ceil(-b.y0) + 3;
  return { w: half * 2, h: footY + 4, footY };
}
export const DINO_META = {};
// sink = hur många bildpunkter av en havsödla som ligger under vattenytan (motorn klipper bort dem i vattnet)
const sinkAv = (art, baby) => { const b = kroppAv(art); if (T[b].kind !== 's') return 0; const c = matt(b, baby); return Math.max(2, R(Math.max(c.H, c.r0 + 0.5) - c.r0 * 0.2)); };
for (const art in SPECIES) { const a = mat(art, false), b = mat(art, true); DINO_META[art] = { w: a.w, h: a.h, footY: a.footY, babyW: b.w, babyH: b.h, babyFootY: b.footY, sink: sinkAv(art, false), babySink: sinkAv(art, true) }; }

function under(P, S) { const c = S.canvas(); c.getContext('2d').drawImage(P.canvas(), 0, 0); return c; }

export function dinoFrame(art, { baby = false, anim = 'idle', frame = 0, mut = null } = {}) {
  if (!SPECIES[art]) art = 'compy'; if (!ANIMS[anim]) anim = 'idle'; if (mut && !MUT[mut]) mut = null;
  const n = ANIMS[anim]; frame = (((frame | 0) % n) + n) % n; baby = !!baby;
  return cached(`dino|${art}|${baby ? 1 : 0}|${anim}|${frame}|${mut || ''}`, () => {
    const M = DINO_META[art], w = baby ? M.babyW : M.w, h = baby ? M.babyH : M.h, fy = baby ? M.babyFootY : M.footY, ox = w >> 1, p = pose(art, anim, frame);
    const F = Form(w, h); F.ox = ox; F.oy = fy; const x = ritaDino(F, art, baby, p, mut);
    const P = F.bake(); P.kontur();
    const S = Pix(w, h), c = matt(kroppAv(art), baby); let rx = c.sk * (p.lie ? 1.15 : 1) - (p.hop || 0) * 0.5; if (p.fly >= 0) rx *= 0.75;
    S.skugga(ox + R((x.hip[0] + x.ch[0]) / 2), fy, Math.max(3, R(rx)), rx >= 12 ? 3 : 2, 0.28);
    return under(P, S); });
}

// porträtt 24×24: huvud och axlar, ritat i egen storlek (inte förstorat)
const IKON = { fish_swim: [4, 2, 1], neck_swim: [4, 0, 2], croc_swim: [4.7, 3, 1], plates: [3.6, -2, 1], armor: [4.4, -1, 1], horns: [4.1, -1, 4], frill_quad: [4.5, -1, 3], duckbill: [4.4, -1, 4], flyer: [3.7, 1, 2], giant_flyer: [3.4, 3, 1], sail: [4.2, 3, 0], rex: [5.8, 2, 1], big_biped: [5.2, 2, 1],
  crest_biped: [4.7, 1, 3], raptor: [4.9, 1, 1], longneck: [5.2, 1, 0], dome: [5.4, 0, 2], ostrich: [4.8, 1, 1], beak_small: [5.8, 0, 0], tiny_biped: [5.4, 1, 0], claws: [4.8, 0, 1] };
export function dinoIcon(art, mut = null) {
  if (!SPECIES[art]) art = 'compy'; if (mut && !MUT[mut]) mut = null;
  return cached(`dinoicon|${art}|${mut || ''}`, () => {
    const body = kroppAv(art), [r, ax, ay] = IKON[body] || [5, 0, 0], ks = r / T[body].c.head.r, p = poseOf('idle', 0, false); p.icon = 1;
    const hd = ritaDino(Matare(), art, false, p, mut, ks).hd, F = Form(24, 24); F.ox = R(10 - ax - hd[0]); F.oy = R(11 + ay - hd[1]);
    ritaDino(F, art, false, p, mut, ks);
    const P = F.bake(); P.kontur(); return P.canvas(); });
}

// en dinosaurie i valfri skala, ritad (inte förminskad) till statyer och souvenirer. Ger en Pix med fötternas mitt i (ox, oy).
export function dinoLiten(art, w, h, ox, oy, ks, { mut = null, baby = false, anim = 'idle', frame = 0 } = {}) { const F = Form(w, h); F.ox = ox; F.oy = oy; ritaDino(F, art, baby, pose(art, anim, frame), mut, ks); return F.bake(); }

// guldbysten till Dinobokens guldstaty: porträttet omfärgat i guld efter ljushet (mörkt → brun kontur, ljust → gräddvitt)
const GULD = [[0x5a, 0x38, 0x18], [0xa8, 0x70, 0x20], [0xd8, 0xa0, 0x30], [0xf6, 0xd0, 0x50], [0xff, 0xf0, 0xa0], [0xff, 0xf8, 0xec]];
export function dinoIconGold(art) {
  return cached(`dinogold|${art}`, () => {
    const src = dinoIcon(art), cv = Object.assign(document.createElement('canvas'), { width: src.width, height: src.height }), c = cv.getContext('2d');
    c.drawImage(src, 0, 0); const im = c.getImageData(0, 0, cv.width, cv.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, k = l < 0.2 ? 0 : l < 0.36 ? 1 : l < 0.52 ? 2 : l < 0.7 ? 3 : l < 0.86 ? 4 : 5;
      [d[i], d[i + 1], d[i + 2]] = GULD[k];
    }
    c.putImageData(im, 0, 0); return cv; });
}

/* ======================================================  ägg  ======================================================= */
// äggform med volym, stora mjuka fläckar som följer rundningen, glans, studsljus nertill och sprickor i tre steg
const FRAGA = { liten: ['.##.', '#..#', '..#.', '.#..', '....', '.#..'], stor: ['.#####.', '##...##', '##...##', '....##.', '...##..', '...##..', '.......', '...##..', '...##..'] };
const SPRICK = [
  [[[8, 2], [9, 5], [7, 7], [9, 9]]],
  [[[8, 2], [9, 5], [7, 7], [9, 9], [8, 11], [11, 12]], [[7, 7], [5, 8], [3, 7]]],
  [[[8, 2], [9, 5], [7, 7], [9, 9], [8, 11], [11, 12], [13, 11]], [[7, 7], [5, 8], [3, 7], [2, 9]], [[8, 11], [6, 13], [7, 15]], [[9, 5], [12, 6], [13, 8]]],
];
function aggFarg(kind, mut) {
  const g = (o) => ({ ...o, skal: ramp(o.shell, 6, { mid: 2, dark: 0.42 }), fl: o.spots.map((c) => ramp(c, 6, { mid: 2, dark: 0.42 })) });
  if (kind === 'fire') return g({ shell: 0x94382c, dark: 0x3a1a1e, spots: [0xf6b040, 0xe8604c], glow: 0xffd070, glow2: 0xf6a040 });
  if (kind === 'winter') return g({ shell: 0xdcebf8, dark: 0x5a74a8, spots: [0x8ad0f4, 0x6a9ce4], glow: 0xffffff, glow2: 0x8ad8f8, sno: 1 });
  if (kind === 'mutant') return g({ shell: 0x8a5cc0, dark: 0x3c2466, spots: [0x86d85a, 0x54b84c], glow: 0xe4ff9a, glow2: 0x86e05a });
  if (kind === 'mystery' || !SPECIES[kind]) return g({ shell: 0xfbecd0, dark: 0xb89868, spots: [0xb884dc, 0xf07860, 0x70a4e8, 0x80bc50, 0xf4c84c], q: 1, glow: mut ? 0xd8ff8a : 0, glow2: 0x86e05a });
  const c = SPECIES[kind].col;
  return g({ shell: mix(c[2], CREAM, 0.35), dark: mix(c[1], 0x9c7a48, 0.4), spots: mut ? [0xa874d0, 0x86e05a] : [mix(c[0], c[2], 0.12), c[3] === 0xfff8ec ? c[1] : c[3]], glow: mut ? 0xd8ff8a : 0, glow2: 0x86e05a });
}
function aggPix(kind, crack, mut, big) {
  const s = big ? 2 : 1, W = 16 * s, H = 20 * s, E = aggFarg(kind, mut), cx = W / 2 - 0.5, cy = big ? 20.5 : 10.2, rx = big ? 11.6 : 5.8, ry = big ? 15 : 7.5, F = Form(W, H);
  const rnd = rng(hash(kind.length, kind.charCodeAt(0), kind.charCodeAt(kind.length - 1)) * 1e6 | 0), fl = [], n = E.q ? 9 : 10;
  for (let i = 0; i < 60 && fl.length < n; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 0.92, q = [Math.cos(a) * d, Math.sin(a) * d, 0.12 + rnd() * 0.15, fl.length % E.fl.length]; if (E.q && Math.abs(q[0]) < 0.5 && Math.abs(q[1]) < 0.62) continue; if (fl.every((o) => Math.hypot(o[0] - q[0], (o[1] - q[1]) * 1.2) > o[2] + q[2] + 0.1)) fl.push(q); }
  F.tube([[cx, cy - ry * 0.42, rx * 0.7], [cx, cy - ry * 0.12, rx * 0.86], [cx, cy + ry * 0.23, rx]], (u, v, x, y) => {
    const nx = (x - cx) / rx, ny = (y - cy) / ry, e = 1 - 0.35 * (nx * nx + ny * ny);
    if (E.sno && ny < -0.42 + 0.12 * Math.sin(nx * 7)) return [E.skal, 0.7];
    for (const q of fl) { const a = (nx - q[0]) / e, b = (ny - q[1]) * 1.15 / e; if (a * a + b * b < q[2] * q[2]) return E.fl[q[3]]; }
    return ny > 0.82 && nx > -0.2 ? [E.skal, 0.25] : E.skal;
  });
  if (E.q) { const G = big ? FRAGA.stor : FRAGA.liten, ox = R(cx - G[0].length / 2 + 0.5), oy = R(cy - G.length / 2 + (big ? 1 : 0.5)); G.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') F.px(ox + i, oy + j, j < G.length / 3 ? 0x9a64c8 : 0x7a4ca8); }); }
  // glansen uppe till vänster
  for (const [a, b] of big ? [[-5, -8], [-4, -9], [-5, -7], [-4, -8], [-6, -5], [-6, -4]] : [[-2, -4], [-3, -2]]) F.px(cx + a + 0.5, cy + b, 0xffffff);
  const lvl = E.glow ? Math.min(3, crack + 1) : crack, cc = E.glow || mix(E.dark, INK, 0.6);
  if (lvl > 0) {
    const seg = (a, b) => { const m = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) || 1; for (let i = 0; i <= m; i++) { const x = R(lerp(a[0], b[0], i / m)), y = R(lerp(a[1], b[1], i / m)); if (!F.has(x, y)) continue; if (big) { if (E.glow) { F.has(x + 1, y) && F.px(x + 1, y, E.glow2); F.has(x, y + 1) && F.px(x, y + 1, E.glow2); } else F.add(x + 1, y + 1, 0.4); } F.px(x, y, cc); } };
    for (const l of SPRICK[lvl - 1]) { let pt = l.map((q) => [q[0] * s, q[1] * s + (big ? 1 : 0)]); if (big) pt = pt.flatMap((q, i) => (i < pt.length - 1 ? [q, [lerp(q[0], pt[i + 1][0], 0.5) + (i % 2 ? 1.6 : -1.6), lerp(q[1], pt[i + 1][1], 0.5)]] : [q])); for (let i = 0; i < pt.length - 1; i++) seg(pt[i], pt[i + 1]); }
    if (crack >= 3) { const hal = mix(E.dark, INK, 0.8), p = big ? [[17, 12], [18, 11], [19, 11], [20, 12], [16, 13], [21, 13]] : [[8, 6], [9, 6]]; for (const [x, y] of p) for (let j = 0; j < (big ? 4 : 2); j++) if (F.has(x, y + j)) F.px(x, y + j, hal); if (big) { F.px(18, 13, CREAM); F.px(18, 14, INK); } }
  }
  const P = F.bake(); P.kontur();
  const S = Pix(W, H); S.skugga(R(cx), R(cy + ry), big ? 11 : 6, big ? 2 : 1, 0.28);
  return under(P, S);
}
const aggArg = (kind, o) => [SPECIES[kind] || kind === 'mutant' || kind === 'winter' || kind === 'fire' ? kind : 'mystery', Math.max(0, Math.min(3, (o && o.crack) | 0)), !!(o && o.mut)];
export function eggCanvas(kind, { crack = 0, mut = false } = {}) { const [k, c, m] = aggArg(kind, { crack, mut }); return cached(`egg|${k}|${c}|${m ? 1 : 0}`, () => aggPix(k, c, m, false)); }
export function eggBig(kind, { crack = 0, mut = false } = {}) { const [k, c, m] = aggArg(kind, { crack, mut }); return cached(`eggbig|${k}|${c}|${m ? 1 : 0}`, () => aggPix(k, c, m, true)); }

const BITAR = [[[0, 2], [3, 0], [7, 1], [6, 4], [4, 6], [1, 5]], [[0, 0], [4, 1], [7, 5], [4, 6], [1, 3]], [[1, 1], [5, 0], [6, 3], [2, 5], [0, 3]], [[0, 1], [3, 0], [5, 3], [2, 4]], [[1, 0], [4, 2], [2, 4], [0, 3]], [[0, 0], [3, 1], [1, 3]]];
export function shellBits(kind) {
  const k = aggArg(kind)[0];
  return cached(`shell|${k}`, () => { const E = aggFarg(k, false);
    return BITAR.map((pts, n) => { const F = Form(10, 9); F.poly(pts.map(([x, y]) => [x + 1, y + 1]), E.skal, { l: 0.35, bev: 0.45 }); if (n < 4) F.px(4, 3, E.fl[n % E.fl.length][2]); const P = F.bake(); P.kontur(); return P.canvas(); }); });
}
