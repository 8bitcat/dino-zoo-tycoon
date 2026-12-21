// dinos.js – alla dinosaurier och ägg i Dino Zoo Tycoon, ritade i kod i Drömgården-stilen (inga bildfiler).
// Gränssnittet står i docs/GRAFIK.md, avsnitt A. Allt ritas i bildpunkter (1 bildpunkt = 1 spelpixel) och vänt ÅT HÖGER.
//
// Så är det byggt: varje kroppsform (body i data.js) har ett litet «skelett» med mått (ben, kropp, hals, huvud, svans)
// och några egna drag (horn, plattor, segel, kam, vingar). Skelettet ritas med runda, skuggade delar (ljus uppifrån
// vänster, mage i artens ljusa färg) och får sedan sel-out-kontur. Ungen har egna mått: stort huvud, stora ögon, korta
// ben – den är inte den vuxna nedskalad. Rörelserna är poser på samma skelett.
//
// Fotpunkten: fötternas mitt ligger på x = w/2, och footY är marklinjen (raden närmast under fötterna).
// Motorn ritar alltså bilden på (x - w/2, y - footY). Markskuggan ingår i bilden och ligger kvar på marken i hopp.
import { Pix, mix, hash, rng, cached } from './kit.js';
import { SPECIES } from '../data.js';

const INK = 0x2a1c1e, CREAM = 0xfff8ec;
const R = Math.round, rad = (d) => d * Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const lp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export const ANIMS = { idle: 4, walk: 4, eat: 4, sleep: 2, happy: 4, roar: 2 };

/* ===================================================  ritbuffert  =================================================== */
// origo = fötternas mitt på marken: y = -1 är raden närmast marken, negativt y är uppåt
function tone(m, s, lu, lv, np) {
  if (m.b && s > m.bt) return s > 0.86 ? m.b[2] : s > m.bt + 0.3 ? m.b[1] : m.b[0];
  let c = s < -0.5 ? m.r[0] : s < 0.22 ? m.r[1] : s < 0.7 ? m.r[2] : m.r[3];
  if (m.pat && !np) { const q = m.pat(lu, lv, s, c); if (q != null) c = q; }
  return c;
}
function Buf(w = 144, h = 120, ox = 72, oy = 98) {
  const d = new Int32Array(w * h).fill(-1);
  const B = { w, h, ox, oy, d,
    p(x, y, c) { x = R(x) + ox; y = R(y) + oy; if (c == null || c < 0 || x < 0 || y < 0 || x >= w || y >= h) return; d[y * w + x] = c; },
    pt(q, c) { B.p(q[0], q[1], c); },
    rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) B.p(x + i, y + j, c); },
    line(a, b, c) { const x0 = R(a[0]), y0 = R(a[1]), x1 = R(b[0]), y1 = R(b[1]), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for (let i = 0; i <= n; i++) B.p(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); },
    // rund del med ljus uppifrån vänster
    blob(cx, cy, rx, ry, m) { rx = Math.max(0.5, rx); ry = Math.max(0.5, ry);
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / (rx + 0.2), ny = (y - cy) / (ry + 0.2); if (nx * nx + ny * ny > 1) continue;
        B.p(x, y, tone(m, ny * 0.85 + nx * 0.32, x - R(cx), y - R(cy))); } },
    // avsmalnande «korv» från a (radie r0) till b (radie r1), skuggad tvärs över
    cap(a, r0, b, r1, m, u0 = 0) { const x0 = a[0], y0 = a[1], dx = b[0] - x0, dy = b[1] - y0, l2 = dx * dx + dy * dy || 1e-6, len = Math.sqrt(l2), rm = Math.max(r0, r1) + 1, np = Math.max(r0, r1) < 1.9;
      for (let y = Math.floor(Math.min(y0, b[1]) - rm); y <= Math.ceil(Math.max(y0, b[1]) + rm); y++)
        for (let x = Math.floor(Math.min(x0, b[0]) - rm); x <= Math.ceil(Math.max(x0, b[0]) + rm); x++) {
          let t = ((x - x0) * dx + (y - y0) * dy) / l2; const tu = t; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ox2 = x - (x0 + dx * t), oy2 = y - (y0 + dy * t), r = r0 + (r1 - r0) * t + 0.3; if (ox2 * ox2 + oy2 * oy2 > r * r) continue;
          B.p(x, y, tone(m, (ox2 * 0.35 + oy2 * 0.9) / r, R(tu * len + u0), R(oy2), np)); } },
    poly(pts, fn) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) { let ins = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j];
          if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; }
        if (ins) B.p(x, y, typeof fn === 'function' ? fn(x, y) : fn); } },
    // ben: w bildpunkter brett, ca på vänstra kolumnerna och cb längst till höger
    limb(x0, y0, x1, y1, w, ca, cb) { y0 = R(y0); y1 = R(y1); const n = Math.max(1, y1 - y0);
      for (let i = 0; i <= y1 - y0; i++) { const x = R(x0 + (x1 - x0) * i / n); for (let j = 0; j < w; j++) B.p(x + j, y0 + i, (w > 1 && j === w - 1) ? cb : ca); } },
    bounds() { let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[y * w + x] >= 0) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > e) e = y; }
      return b < 0 ? null : { x0: a - ox, x1: b - ox, y0: c - oy, y1: e - oy }; } };
  return B;
}

/* =====================================================  färger  ===================================================== */
const MUT = {
  albino: { col: [0xfff2e2, 0xd8b4ac, 0xffffff, 0xffb4c0], eye: 0xe0486a, light: 0xffffff },
  gold: { col: [0xf6d050, 0xa87020, 0xfff0a0, 0xd8a030], eye: INK, light: 0xfffbe0 },
  neon: { col: [0x2edc9a, 0x147a78, 0xc8ffd0, 0xe8ff70], eye: INK, light: 0xd8fff0 },
  crystal: { col: [0xa8e4f0, 0x4e8ec8, 0xe8fbff, 0xffffff], eye: 0x284a88, light: 0xffffff },
  shadow: { col: [0x4a2c6c, 0x1c1230, 0x6c4898, 0xb468e8], eye: 0xfff070, light: 0x9a6cd0 },
  frost: { col: [0xe4ecf6, 0x6a84b0, 0xffffff, 0x5cc0f0], eye: 0x284a88, light: 0xffffff },   // bara ur vinterägget
};
const mod = (a, n) => ((a % n) + n) % n;
const MUTPAT = {
  gold: (lu, lv, s) => (s < -0.4 && hash(lu, lv, 3) < 0.3) ? 0xfffff0 : (s > 0 && s < 0.22 && hash(lu, lv, 5) < 0.12) ? 0xfff0a0 : null,
  neon: (lu, lv, s) => (mod(lu, 3) === 0 && s < 0.22) ? 0xe8ffa8 : null,
  crystal: (lu, lv, s) => hash(lu, lv, 4) < 0.05 ? 0xffffff : mod(lu + lv, 5) === 0 ? 0xe8fbff : mod(lu - lv, 7) === 0 ? 0x7cc0e4 : null,
  shadow: (lu, lv, s) => (s < 0.1 && hash(lu, lv, 9) < 0.06) ? 0x8a5cc0 : null,
  frost: (lu, lv, s) => (s < -0.25 && hash(lu, lv, 6) < 0.22) ? 0xffffff : (s > 0.1 && hash(lu, lv, 8) < 0.07) ? 0x8ad8f8 : null,
};
function makeColors(col, mut, pat) {
  const M = mut ? MUT[mut] : null; if (M) col = M.col;
  const [base, dark, belly, det] = col;
  const hi = mix(base, M ? M.light : 0xfff6d0, mut === 'shadow' ? 0.4 : 0.45), sh = mix(base, dark, 0.6);
  const r = [hi, base, sh, dark], b = [belly, mix(belly, dark, 0.25), mix(belly, dark, 0.5)];
  const fc = mix(dark, INK, 0.2), fd = mix(dark, INK, 0.42);
  const detR = [mix(det, CREAM, 0.5), det, mix(det, dark, 0.4), mix(det, INK, 0.5)];
  let fn = null;
  if (M) fn = MUTPAT[mut] || null;
  else if (pat) { const pc = pat[1] === 'det' ? det : pat[1] === 'dark' ? sh : pat[1] === 'belly' ? belly : hi, sp = pat[2] || 4;
    if (pat[0] === 'stripes') fn = (lu, lv, s) => (mod(lu, sp) === 0 && s < 0.12) ? pc : null;
    else if (pat[0] === 'back') fn = (lu, lv, s) => s < -0.6 ? pc : null;
    else if (pat[0] === 'spots') fn = (lu, lv, s) => (s < 0.15 && hash(lu >> 1, lv >> 1, sp) < 0.2) ? pc : null;
    else if (pat[0] === 'armor') fn = (lu, lv, s) => s >= 0.25 ? null : (mod(lu, 3) === 0 && mod(lv, 2) === 0) ? hi : (mod(lu, 3) === 1 && mod(lv, 2) === 0) ? dark : null; }
  return { skin: { r, b, bt: 0.32, pat: fn }, top: { r, pat: M ? fn : null }, plain: { r }, jaw: { r: [b[0], b[0], b[1], b[2]] },
    arm: { r: [base, sh, sh, dark] }, far: { r: [fc, fc, fd, fd] }, det: { r: detR }, detFar: { r: [detR[2], detR[2], detR[3], detR[3]] },
    horn: { r: mut === 'shadow' ? [0xd8c0f0, 0xb49ad8, 0x8a70b4, 0x5c4888] : [CREAM, 0xf0e4cc, 0xd8c8ac, 0xa89880] },
    beak: { r: [mix(det, CREAM, 0.35), mix(det, dark, 0.15), mix(det, dark, 0.5), mix(det, INK, 0.5)] },
    wing: mix(base, dark, 0.42), wingDk: mix(dark, INK, 0.15), eye: M ? M.eye : INK, lid: mix(dark, INK, 0.25), base, dark, belly, hi, sh, mut };
}

/* ======================================================  poser  ===================================================== */
function poseOf(anim, f, fly, swim) {
  const p = { bob: 0, hop: 0, eat: 0, tail: 0, step: -1, blink: 0, open: 0, lie: 0, happy: 0, br: 0, fly: -1, f };
  if (anim === 'idle') { p.tail = [0, 1, 0, -1][f]; p.br = (f === 1 || f === 2) ? 1 : 0; p.blink = f === 3 ? 1 : 0; }
  else if (anim === 'walk') { p.step = f; p.bob = f & 1; p.tail = [1, 0, -1, 0][f]; if (fly) p.fly = f; }
  else if (anim === 'eat') { p.eat = [0.55, 1, 1, 0.9][f]; p.open = f === 2 ? 1 : 0; p.tail = f === 1 ? 1 : 0; p.chew = f === 3 ? 1 : 0; }
  else if (anim === 'sleep') { p.lie = 1; p.br = f; }
  else if (anim === 'happy') { p.hop = [0, 2, 3, 1][f]; p.happy = 1; p.open = 1; p.tail = [1, -1, 1, -1][f]; if (fly) p.fly = f; }
  // vrålet (rapport 2, r2a9): huvudet upp, gapet stort, svansen rak bakåt
  else if (anim === 'roar') { p.eat = [-0.35, -0.5][f]; p.open = 1; p.roar = 1; p.tail = [1, -1][f]; }
  // havsödlan hoppar högt ur vattnet när den är glad (vattenshowen)
  if (swim && anim === 'happy') { p.hop = [0, 6, 10, 4][f]; p.jump = 1; }
  return p;
}
const STEP = (s) => [[s, 0], [0, 0], [-s, 0], [0, 1]];
const I1 = (v) => Math.max(1, R(v));

function eyeDraw(B, x, y, p, C, es) {
  x = R(x); y = R(y);
  if (p.lie || p.blink) { B.p(x, y, C.lid); if (es) B.p(x + 1, y, C.lid); if (es === 2) B.p(x - 1, y, C.lid); return; }
  if (p.happy && es) { B.p(x - 1, y, C.eye === INK ? INK : C.eye); B.p(x, y - 1, C.eye); B.p(x + 1, y, C.eye); return; }
  if (!es) { B.p(x, y, C.eye); return; }
  if (es === 1) { B.p(x, y - 1, C.eye); B.p(x, y, C.eye === INK ? 0x4a3a48 : C.eye); return; }
  B.p(x, y - 1, C.mut === 'shadow' ? 0xffffd0 : CREAM); B.p(x + 1, y - 1, C.eye); B.p(x, y, C.eye); B.p(x + 1, y, C.eye);
}

/* =====================================================  huvudet  ==================================================== */
// hd = skallens mitt, ang = nosens riktning (radianer, 0 = rakt åt höger). h: r skalle, len nos, r1 nosspets.
function drawHead(B, hd, ang, h, p, C, F, ctx) {
  const ca = Math.cos(ang), sa = Math.sin(ang), hr = h.r;
  const hp = (al, up) => [hd[0] + ca * al - sa * up, hd[1] - sa * al - ca * up];
  ctx.hd = hd; ctx.ha = ang; ctx.hr = hr; ctx.hp = hp; ctx.hl = (al, up) => hp(al * hr, up * hr); ctx.h = h;
  if (F.head) F.head(B, ctx, C, p);
  const open = p.open ? (h.open ?? 0.5) * (p.roar ? 1.5 : 1) : p.chew ? 0.15 : 0, drop = h.drop || 0;
  const jr = hr * (h.jaw ?? 0.6), j0 = hp(-hr * 0.1, -hr * 0.45), a2 = ang - open, jl = Math.max(1, h.len - h.r1 * 0.7);
  const j1 = [j0[0] + Math.cos(a2) * jl, j0[1] - Math.sin(a2) * jl - drop * 0.8];
  B.cap(j0, jr, j1, h.r1 * 0.7, C.jaw);
  const tip = hp(h.len, -drop);
  B.cap(hd, hr, tip, h.r1, C.top);
  if (h.beak) { const t = 1 - h.beak / h.len; B.cap(lp(hd, tip, t), lerp(hr, h.r1, t) - 0.1, tip, h.r1, C.beak); B.cap(lp(j0, j1, t + 0.1), h.r1 * 0.7, j1, h.r1 * 0.6, C.beak); }
  if (h.teeth) for (let a = hr * 0.8; a < h.len + h.r1 * 0.5; a += 2) { const t = Math.min(1, a / h.len), q = hp(a, -lerp(hr, h.r1, t) - 0.3 - drop * t); B.pt(q, CREAM); }
  const e = h.eye || [0.3, 0.25]; const ep = hp(hr * e[0], hr * e[1]);
  eyeDraw(B, ep[0], ep[1], p, C, h.es || 0);
  if (h.brow && !p.lie) { B.p(R(ep[0]) - 1, R(ep[1]) - 2, C.dark); B.p(R(ep[0]), R(ep[1]) - 2, C.dark); B.p(R(ep[0]) + 1, R(ep[1]) - 1 - (h.es ? 1 : 0), C.dark); }
  if (hr >= 2.4 && !h.beak) B.pt(hp(h.len - 0.2, h.r1 * 0.35), C.sh);
  if (p.happy && hr >= 2) B.pt(hp(hr * 0.1, -hr * 0.35), 0xff9ab0);
  if (F.headPost) F.headPost(B, ctx, C, p);
}

function tailPts(start, T, ta, lie) {
  const n = Math.max(3, Math.ceil(T.len / 2.5)), sl = T.len / n, r1 = T.r1 ?? 0.5; let x = start[0], y = start[1], a = ta;
  if (y > -T.r - 0.4) y = -T.r - 0.4;
  const pts = [[x, y, T.r]];
  for (let i = 1; i <= n; i++) { if (!lie) a += rad(T.curl || 0); x += Math.cos(a) * sl; y -= Math.sin(a) * sl; const r = lerp(T.r, r1, i / n); if (y > -r - 0.4) y = -r - 0.4; pts.push([x, y, r]); }
  return pts;
}
function drawTail(B, pts, m) { let u = 2; for (let i = 0; i < pts.length - 1; i++) { B.cap(pts[i], pts[i][2], pts[i + 1], pts[i + 1][2], m, u); u += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); } }
function headTarget(n0, N, h, idle, eat, lie) {
  if (lie) return [n0[0] + Math.max(N.len * 0.9, h.r * 1.2), -(h.r * 1.05 + 0.6)];
  if (!eat) return idle;
  const gy = -(h.r + 1.2), dyy = gy - n0[1]; let t = [n0[0] + Math.max(N.len * 0.6, Math.sqrt(Math.max(0, N.len * N.len - dyy * dyy))), gy];
  const vx = t[0] - n0[0], vy = t[1] - n0[1], l = Math.hypot(vx, vy), mx = N.len * (N.str ?? 1.7) + 1; if (l > mx) t = [n0[0] + vx / l * mx, n0[1] + vy / l * mx];
  return lp(idle, t, eat);
}

/* ==================================================  tvåbenta  ====================================================== */
function bleg(B, c, hip, dx, lift, far, C, p, F, ctx) {
  const L = c.leg, w = I1(L.w), foot = I1(L.foot), fh = I1(L.fh || 1), hop = p.hop || 0, m = far ? C.far : C.top;
  const ca = far ? C.far.r[0] : C.base, cb = far ? C.far.r[2] : C.sh, cf = far ? C.far.r[2] : C.sh;
  if (p.lie) { B.blob(hip[0] + L.tw * 0.4, -L.th - 0.5, L.tw, L.th, m); for (let j = 0; j < fh; j++) B.rect(R(hip[0] + L.tw * 0.5), -1 - j, foot + 1, 1, cf); return; }
  const back = L.back ?? (w > 1 ? w * 0.5 : 0), gy = -1 - lift - hop, fx = R(hip[0] + dx - back), ky = hip[1] + L.th * 0.7;
  if (ky < gy) B.limb(hip[0] + dx * 0.4 + back * 0.6 - (w > 1 ? 0.5 : 0), ky, fx, gy, w, ca, cb);
  for (let j = 0; j < fh; j++) B.rect(fx, gy - j, foot - (j ? 1 : 0), 1, j ? ca : cf);
  if (!far && c.k >= 0.9 && foot >= 3) B.p(fx + foot - 1, gy, C.horn.r[1]);
  B.blob(hip[0] + dx * 0.3, hip[1] + L.th * 0.3, L.tw, L.th, m);
  if (!far && F.foot) F.foot(B, ctx, C, p, [fx, gy, foot]);
}
function biped(B, c, p, C, F) {
  const lie = p.lie, hop = p.hop || 0, eat = p.eat || 0, k = c.k;
  const th = lie ? 0 : rad(c.pitch + eat * (c.eatP ?? -20));
  const hx = c.hx || 0, hy = lie ? -c.r0 - 0.4 : -c.H - hop - (p.bob || 0);
  const dx = Math.cos(th), dy = -Math.sin(th);
  const p0 = [hx - dx * c.len * 0.3, hy - dy * c.len * 0.3], p1 = [hx + dx * c.len * 0.7, hy + dy * c.len * 0.7 + (lie ? c.r0 - c.r1 : 0)];
  const ctx = { c, k, fk: c.fk ?? 1, p0, p1, r0: c.r0, r1: c.r1, lie, hip: [hx, hy],
    top: (t, o = 0) => { const q = lp(p0, p1, t), r = lerp(c.r0, c.r1, Math.max(0, Math.min(1, t))) + o; return [q[0] + dy * r, q[1] - dx * r]; }, nrm: [dy, -dx], ax: [dx, dy] };
  const T = c.tail, ta = lie ? Math.PI + 0.05 : Math.PI - rad(T.up || 0) - (p.tail || 0) * (T.wag ?? 0.13) - eat * 0.22 + (th - rad(c.pitch)) * 0.3;
  ctx.tail = tailPts([p0[0] + dx * c.r0 * 0.2, p0[1] + dy * c.r0 * 0.2 - c.r0 * 0.1], T, ta, lie);
  const N = c.neck, na = rad(N.ang) + (th - rad(c.pitch)) * 0.5, n0 = [p1[0] - dx * c.r1 * 0.1, p1[1] - c.r1 * 0.35];
  const idle = [n0[0] + Math.cos(na) * N.len, n0[1] - Math.sin(na) * N.len + (p.br ? 1 : 0)];
  const hd = headTarget(n0, N, c.head, idle, eat, lie);
  const ha = lie ? 0 : rad(c.head.ang || 0) - eat * rad(c.head.eat ?? 38);
  ctx.n0 = n0; ctx.hd = hd;
  const st = STEP(I1(c.leg.s || 1)), ws = p.step >= 0, gap = R(c.leg.gap ?? 1);
  const nl = ws ? st[p.step] : [0, 0], fl = ws ? st[(p.step + 2) % 4] : [gap, 0];
  // armarnas fäste
  const A = c.arm; let aS, aE, aE2;
  if (A) { aS = [p1[0] - dx * c.r1 * 0.25, p1[1] + c.r1 * 0.5]; const aa = rad(A.ang ?? -55) + (th - rad(c.pitch)) + (p.happy ? (p.tail > 0 ? 0.5 : 0.1) : 0) + (ws ? (p.step === 0 ? 0.2 : p.step === 2 ? -0.2 : 0) : 0);
    aE = lie ? [aS[0] + A.len, Math.min(-1, aS[1] + 1)] : [aS[0] + Math.cos(aa) * A.len, Math.min(-1 - hop, aS[1] - Math.sin(aa) * A.len)];
    aE2 = lie ? [aE[0] + 1.5 * k, aE[1]] : [aS[0] + 1.5 * k + Math.cos(aa + 0.25) * A.len, Math.min(-1 - hop, aS[1] - Math.sin(aa + 0.25) * A.len)]; ctx.hand = aE; ctx.hand2 = aE2; ctx.aS = aS; }
  bleg(B, c, [hx + (lie ? 2 * k : 0), hy], fl[0], fl[1], 1, C, p, F, ctx);
  if (A && !lie) { B.cap([aS[0] + 1.5 * k, aS[1]], A.r, aE2, A.r * 0.8, C.far); if (F.handFar) F.handFar(B, ctx, C, p); }
  if (F.pre) F.pre(B, ctx, C, p);
  drawTail(B, ctx.tail, C.skin);
  if (F.tail) F.tail(B, ctx, C, p);
  B.cap(n0, N.r, hd, N.r1 ?? N.r, C.skin);
  B.cap(p0, c.r0, p1, c.r1, C.skin);
  if (F.post) F.post(B, ctx, C, p);
  drawHead(B, hd, ha, c.head, p, C, F, ctx);
  bleg(B, c, [hx, hy], nl[0], nl[1], 0, C, p, F, ctx);
  if (A) { B.cap(aS, A.r, aE, A.r * 0.8, C.arm); if (A.r < 0.8) B.pt(aE, C.horn.r[1]); if (F.hand) F.hand(B, ctx, C, p); }
  return ctx;
}

/* ==================================================  fyrbenta  ====================================================== */
function qleg(B, x, top, dx, lift, w, far, C, p, lie, big) {
  const ca = far ? C.far.r[0] : C.base, cb = far ? C.far.r[2] : C.sh, hop = p.hop || 0;
  if (lie) { B.rect(R(x), -2, w + 2, 2, ca); B.rect(R(x), -1, w + 2, 1, cb); B.p(R(x) + w + 1, -1, far ? cb : C.dark); return; }
  const gy = -1 - lift - hop; B.limb(x, top, x + dx, gy, w, ca, cb);
  const fx = R(x + dx); for (let j = 0; j < w; j++) B.p(fx + j, gy, far ? cb : C.dark);
  if (big && !far) { B.p(fx + w, gy, C.dark); B.p(fx, gy, C.horn.r[2]); if (w > 3) B.p(fx + 2, gy, C.horn.r[2]); }
}
function quad(B, c, p, C, F) {
  const lie = p.lie, hop = p.hop || 0, eat = p.eat || 0, k = c.k, bob = p.bob || 0;
  const dip = lie ? 0 : eat * (c.dip ?? Math.min(3 * k, c.Hf * 0.35));
  const yR = lie ? -c.r0 - 0.4 : -(c.Hr + c.r0) - hop - bob, yF = lie ? -c.r1 - 0.4 : -(c.Hf + c.r1) - hop - bob + dip;
  const p0 = [-c.len / 2, yR], p1 = [c.len / 2, yF], L = Math.hypot(c.len, yF - yR), dx = c.len / L, dy = (yF - yR) / L;
  const ctx = { c, k, fk: c.fk ?? 1, p0, p1, r0: c.r0, r1: c.r1, lie,
    top: (t, o = 0) => { const q = lp(p0, p1, t), r = lerp(c.r0, c.r1, Math.max(0, Math.min(1, t))) + o; return [q[0] + dy * r, q[1] - dx * r]; }, nrm: [dy, -dx], ax: [dx, dy] };
  const T = c.tail, ta = lie ? Math.PI + 0.05 : Math.PI - rad(T.up || 0) - (p.tail || 0) * (T.wag ?? 0.13) - eat * 0.1;
  ctx.tail = tailPts([p0[0] - c.r0 * 0.3, p0[1] - c.r0 * (T.at ?? 0.15)], T, ta, lie);
  const N = c.neck, na = rad(p.icon ? Math.max(N.ang, 28) : N.ang), n0 = [p1[0] + c.r1 * (N.fx ?? 0.45), p1[1] - c.r1 * (N.fy ?? 0.3)];
  const idle = [n0[0] + Math.cos(na) * N.len, n0[1] - Math.sin(na) * N.len + (p.br ? 1 : 0)];
  const hd = headTarget(n0, N, c.head, idle, eat, lie);
  const ha = lie ? rad(c.head.lieAng ?? 0) : rad(p.icon ? Math.max(c.head.ang || 0, -9) : c.head.ang || 0) - eat * rad(c.head.eat ?? 30);
  ctx.n0 = n0; ctx.hd = hd;
  const G = c.leg, w = I1(G.w), off = R(G.off ?? 2), st = STEP(I1(G.s || 1)), ws = p.step >= 0, big = k >= 0.9 && w >= 3;
  const xr = R(p0[0] + (G.rx ?? -c.r0 * 0.35)), xf = R(p1[0] + (G.fx ?? -w + c.r1 * 0.25)), tr = yR + c.r0 * 0.35, tf = yF + c.r1 * 0.35;
  const s = (i) => ws ? st[(p.step + i) % 4] : [0, 0];
  qleg(B, xr + off, tr, s(2)[0], s(2)[1], w, 1, C, p, lie, big); qleg(B, xf + off, tf, s(0)[0], s(0)[1], w, 1, C, p, lie, big);
  if (F.pre) F.pre(B, ctx, C, p);
  drawTail(B, ctx.tail, C.skin);
  if (F.tail) F.tail(B, ctx, C, p);
  B.cap(n0, N.r, hd, N.r1 ?? N.r, C.skin);
  B.cap(p0, c.r0, p1, c.r1, C.skin);
  if (G.thigh && !lie) { B.blob(xr + w / 2 + s(0)[0] * 0.3, tr + G.thigh * 0.2, G.thigh, G.thigh * 1.15, C.plain); }
  if (F.post) F.post(B, ctx, C, p);
  drawHead(B, hd, ha, c.head, p, C, F, ctx);
  qleg(B, xr, tr, s(0)[0], s(0)[1], w, 0, C, p, lie, big); qleg(B, xf, tf, s(2)[0], s(2)[1], w, 0, C, p, lie, big);
  return ctx;
}

/* ==================================================  flygödlor  ===================================================== */
function wingDraw(B, S, tip, root, C, far) {
  const m = lp(lp(tip, root, 0.5), S, 0.12), fill = far ? C.far.r[1] : C.wing;
  const vx = tip[0] - S[0], vy = tip[1] - S[1], el = [S[0] + vx * 0.38 + Math.abs(vy) * 0.16 + 1, S[1] + vy * 0.38 - Math.abs(vx) * 0.1];
  B.poly([S, el, tip, m, root], fill);
  B.line(S, el, far ? C.far.r[0] : C.hi); B.line(el, tip, far ? C.far.r[0] : C.hi); B.line(el, m, far ? C.far.r[3] : C.wingDk);
  B.line(root, m, far ? C.far.r[3] : C.wingDk); B.line(m, tip, far ? C.far.r[3] : C.wingDk); return;
  B.line(S, m, far ? C.far.r[3] : C.wingDk); B.line(root, m, far ? C.far.r[3] : C.wingDk); B.line(m, tip, far ? C.far.r[3] : C.wingDk);
  B.line(S, tip, far ? C.far.r[0] : C.hi); B.line([S[0], S[1] + 1], lp([S[0], S[1] + 1], tip, 0.6), far ? C.far.r[0] : C.base);
}
function flying(B, c, p, C, F) {
  const k = c.k, f = p.fly, W = c.wing, alt = W.alt + [0, 1, 0, -1][f] + (p.hop || 0), y = -alt - c.r0;
  const p0 = [-c.len * 0.5, y + 0.6 * k], p1 = [c.len * 0.5, y - 0.6 * k];
  const ctx = { c, k, fk: c.fk ?? 1, p0, p1, r0: c.r0, r1: c.r1, fly: 1 };
  const S = [p1[0] - c.r1 * 0.2, p1[1] - c.r1 * 0.5], root = [p0[0] - c.len * 0.25, p0[1] + c.r0 * 0.1];
  const tp = [[-0.5, -0.9], [-0.9, -0.35], [-0.55, 0.7], [-0.95, 0.05]][f], tip = [S[0] + tp[0] * W.span, S[1] + tp[1] * W.span];
  const tf = [[-0.3, -0.85], [-0.7, -0.45], [-0.4, 0.5], [-0.75, -0.1]][f];
  wingDraw(B, [S[0] + 1.5 * k, S[1]], [S[0] + 1.5 * k + tf[0] * W.span, S[1] + tf[1] * W.span], [root[0] + 1.5 * k, root[1]], C, 1);
  const lg = c.H * 0.8 + 1.5; B.line([p0[0], p0[1] + c.r0 * 0.5], [p0[0] - lg, p0[1] + c.r0 * 0.5 + 1], C.far.r[0]); B.line([p0[0], p0[1]], [p0[0] - lg, p0[1] + (f & 1)], C.sh);
  const N = c.neck, na = rad(14), n0 = [p1[0], p1[1] - c.r1 * 0.2], hd = [n0[0] + Math.cos(na) * N.len * 0.85, n0[1] - Math.sin(na) * N.len * 0.85];
  B.cap(n0, N.r, hd, N.r1 ?? N.r, C.skin);
  B.cap(p0, c.r0, p1, c.r1, C.skin);
  ctx.n0 = n0;
  drawHead(B, hd, rad(-6), c.head, p, C, F, ctx);
  wingDraw(B, S, tip, root, C, 0);
  return ctx;
}
// stående flygödla: vingen ihopvikt längs kroppen, handleden i marken som ett framben
function foldedWing(B, ctx, C, p) {
  const k = ctx.k, W = ctx.c.wing, S = ctx.top(0.85, -0.5), hipp = lp(ctx.p0, ctx.p1, 0.1);
  const tip = ctx.lie ? [ctx.p0[0] - W.fold * 0.9, -1.5 - W.fold * 0.25] : [ctx.p0[0] - W.fold * 0.75 - (p.tail || 0) * 0.5, ctx.p0[1] - W.fold * 0.75];
  if (!ctx.lie) { const g = [ctx.p1[0] + 1.2 * k + (p.step === 0 ? 1 : 0), -1 - (p.hop || 0)]; B.line([S[0] + 0.5, S[1] + 1], g, C.sh); B.p(g[0] + 1, g[1], C.horn.r[1]); }
  B.poly([S, tip, [hipp[0], hipp[1] + ctx.r0 * 0.6], [lp(S, hipp, 0.4)[0] + 1, hipp[1] + ctx.r0 * 0.4]], C.wing);
  B.line([hipp[0], hipp[1] + ctx.r0 * 0.6], tip, C.wingDk);
  B.line(S, tip, C.hi);
}

/* ==================================================  havsödlor  ===================================================== */
// Lagunen (rapport 2, r2s5): kroppen ligger lågt och har fyra fenor i stället för ben. I vattnet ritar motorn bara det
// som är ovanför ytan (sink i DINO_META), så att ryggen, halsen och huvudet syns. På land ligger den på magen.
function flipper(B, root, len, ang, w, m) {
  const tip = [root[0] + Math.cos(ang) * len, Math.min(-1, root[1] - Math.sin(ang) * len)];
  B.cap(root, w, tip, Math.max(0.5, w * 0.4), m); return tip;
}
function swimmer(B, c, p, C, F) {
  const k = c.k, lie = p.lie, eat = p.eat || 0, hop = (p.hop || 0) * (c.jump ?? 1);
  const th = rad(hop * 2.4 - eat * 6), y = -Math.max(c.H, c.r0 + 0.5) - hop - (p.bob || 0) * 0.5;
  const dx = Math.cos(th), dy = -Math.sin(th);
  const p0 = [-dx * c.len * 0.5, y - dy * c.len * 0.5], p1 = [dx * c.len * 0.5, y + dy * c.len * 0.5];
  const ctx = { c, k, fk: c.fk ?? 1, p0, p1, r0: c.r0, r1: c.r1, lie, swim: 1,
    top: (t, o = 0) => { const q = lp(p0, p1, t), r = lerp(c.r0, c.r1, Math.max(0, Math.min(1, t))) + o; return [q[0] + dy * r, q[1] - dx * r]; }, nrm: [dy, -dx], ax: [dx, dy] };
  // simtaget: fenorna slår fram och tillbaka
  const sw = p.step >= 0 ? [0.55, 0.15, -0.45, 0.15][p.step] : p.jump ? -0.6 : (p.br ? 0.2 : 0);
  const Fl = c.fl, fr = [p1[0] - c.r1 * 0.45, p1[1] + c.r1 * 0.55], rr = [p0[0] + c.r0 * 0.35, p0[1] + c.r0 * 0.55];
  const fa = rad(-155) + sw, ra = rad(-160) - sw * 0.8;
  flipper(B, [fr[0] + 1.4 * k, fr[1] - 0.6], Fl.f, fa + 0.25, Fl.w, C.far);
  flipper(B, [rr[0] + 1.2 * k, rr[1] - 0.6], Fl.r, ra + 0.25, Fl.w * 0.85, C.far);
  const T = c.tail, ta = lie ? Math.PI + 0.05 : Math.PI - rad(T.up || 0) - (p.tail || 0) * (T.wag ?? 0.13) + th * 0.6;
  ctx.tail = tailPts([p0[0] + dx * c.r0 * 0.3, p0[1] + dy * c.r0 * 0.3], T, ta, lie);
  const N = c.neck, na = rad(N.ang) + th * 0.5, n0 = [p1[0] - dx * c.r1 * 0.3, p1[1] - c.r1 * 0.3];
  const idle = [n0[0] + Math.cos(na) * N.len, n0[1] - Math.sin(na) * N.len + (p.br ? 1 : 0)];
  const hd = headTarget(n0, N, c.head, idle, eat, lie);
  const ha = lie ? 0 : rad(c.head.ang || 0) - eat * rad(c.head.eat ?? 30) + th * 0.5;
  ctx.n0 = n0; ctx.hd = hd;
  if (F.pre) F.pre(B, ctx, C, p);
  drawTail(B, ctx.tail, C.skin);
  if (F.tail) F.tail(B, ctx, C, p);
  B.cap(n0, N.r, hd, N.r1 ?? N.r, C.skin);
  B.cap(p0, c.r0, p1, c.r1, C.skin);
  if (F.post) F.post(B, ctx, C, p);
  drawHead(B, hd, ha, c.head, p, C, F, ctx);
  flipper(B, fr, Fl.f, fa, Fl.w, C.top);
  flipper(B, rr, Fl.r, ra, Fl.w * 0.85, C.top);
  return ctx;
}
// fena på ryggen (fisködlan) och stjärtfena
function finTri(B, a, b, tip, m) { B.poly([a, tip, b], (x) => x < tip[0] - 0.5 ? m.r[0] : m.r[1]); B.line(a, tip, m.r[0]); }

/* ===========================================  kroppsformerna (body i data.js)  ======================================= */
// drag längs ryggen: plattor (stego) och segel (spino)
function spinePt(ctx, u) {   // u 0..1 längs kroppens rygg, 1..2 vidare ut på svansen
  if (u >= 0) { const t = 1 - u; return { q: ctx.top(t, -1), n: ctx.nrm }; }
  const T = ctx.tail, f = -u * (T.length - 1), i = Math.min(T.length - 2, Math.floor(f)), a = T[i], b = T[i + 1], t = f - i;
  const ddx = b[0] - a[0], ddy = b[1] - a[1], l = Math.hypot(ddx, ddy) || 1, n = [-ddy / l, ddx / l], r = lerp(a[2], b[2], t) - 1;
  return { q: [lerp(a[0], b[0], t) + n[0] * r, lerp(a[1], b[1], t) + n[1] * r], n };
}
function plate(B, q, n, h, w, m) {
  const ax = [-n[1], n[0]], P = (a, u) => [q[0] + ax[0] * a + n[0] * u, q[1] + ax[1] * a + n[1] * u];
  const cx = q[0] + n[0] * h * 0.5;
  B.poly([P(-w * 0.6, -1), P(-w, h * 0.45), P(0, h + 0.6), P(w, h * 0.45), P(w * 0.6, -1)], (x) => x < cx - 0.2 ? m.r[0] : x > cx + w * 0.45 ? m.r[2] : m.r[1]);
}
const F = {
  tiny_biped: {},
  fish_swim: {
    pre(B, x, C) { const a = x.top(0.62, -1), b = x.top(0.25, -1), n = x.nrm, h = 4.2 * x.k, t = x.top(0.32, -1); finTri(B, a, b, [t[0] + n[0] * h - 1.2 * x.k, t[1] + n[1] * h], C.det); },
    tail(B, x, C) { const T = x.tail, e = T[T.length - 1], k = x.k; B.poly([[e[0] + 1.2, e[1]], [e[0] - 2.6 * k, e[1] - 4.6 * k], [e[0] - 1.2 * k, e[1]], [e[0] - 2.2 * k, e[1] + 3.4 * k]], C.det.r[1]); B.line([e[0] + 1, e[1]], [e[0] - 2.6 * k, e[1] - 4.6 * k], C.det.r[0]); },
    headPost(B, x, C) { B.pt(x.hp(x.h.len * 0.55, x.h.r1 * 0.2), C.sh); },
  },
  neck_swim: {
    post(B, x, C) { if (x.k < 0.5) return; for (const t of [0.25, 0.5, 0.75]) B.pt(x.top(t, -0.6), C.det.r[1]); },
    headPost(B, x, C) { B.pt(x.hl(-0.3, 0.55), C.det.r[1]); },
  },
  croc_swim: {
    pre(B, x, C) { const k = x.k; for (let i = 0; i < 6; i++) { const S = spinePt(x, lerp(0.9, -0.6, i / 5)); const q = S.q, h = (2.2 - Math.abs(i - 2) * 0.3) * k; B.line(q, [q[0] + S.n[0] * h, q[1] + S.n[1] * h], C.det.r[i & 1 ? 2 : 1]); } },
    tail(B, x, C) { const T = x.tail, e = T[T.length - 1], a = T[T.length - 3] || T[0], k = x.k; B.poly([[a[0], a[1]], [e[0] - 3.4 * k, e[1] + 3.6 * k], [e[0] - 1, e[1] - 1.4 * k]], C.det.r[2]); B.line([a[0], a[1] + 1], [e[0] - 3.4 * k, e[1] + 3.6 * k], C.det.r[1]); },
    headPost(B, x, C) { B.pt(x.hl(-0.6, 0.75), C.det.r[1]); B.pt(x.hl(-0.95, 0.55), C.det.r[2]); },
  },
  beak_small: {
    tail(B, x, C) { const T = x.tail; for (let i = 1; i < T.length - 1; i++) { const q = T[i]; B.line([q[0], q[1] - q[2]], [q[0] - 1 * x.k, q[1] - q[2] - 2.4 * x.k], i & 1 ? C.det.r[1] : C.det.r[2]); } },
    headPost(B, x, C) { B.pt(x.hl(-0.35, -0.75), C.horn.r[1]); if (x.hr > 2.6) B.pt(x.hl(-0.55, -0.95), C.horn.r[2]); },
  },
  ostrich: {
    tail(B, x, C) { const T = x.tail, e = T[T.length - 1], a = T[T.length - 2]; B.poly([[a[0], a[1] - 1.2], [e[0] - 2.2 * x.k, e[1] - 2.2 * x.k], [e[0] - 3 * x.k, e[1] + 0.6], [a[0], a[1] + 1.4]], C.det.r[1]); B.line([a[0], a[1] - 1], [e[0] - 2.2 * x.k, e[1] - 2.2 * x.k], C.det.r[0]); },
    hand(B, x, C) { if (x.lie) return; const s = lp(x.aS, x.hand, 0.3); B.poly([s, x.hand, [x.hand[0] - 2.6 * x.k, x.hand[1] + 0.8 * x.k], [s[0] - 2 * x.k, s[1] + 0.5]], C.det.r[1]); B.line(s, x.hand, C.det.r[0]); },
    headPost(B, x, C) { B.pt(x.hl(-0.9, 0.9), C.det.r[1]); B.pt(x.hl(-1.5, 1.2), C.det.r[1]); },
  },
  frill_quad: {
    head(B, x, C) { const q = x.hl(-0.75, 0.62), f = x.fk; B.blob(q[0], q[1], x.hr * 0.95 * f, x.hr * 1.3 * f, C.det); B.blob(q[0] + 0.4, q[1] + 0.4, x.hr * 0.5 * f, x.hr * 0.8 * f, { r: [C.det.r[2], C.det.r[2], C.det.r[3], C.det.r[3]] }); },
    headPost(B, x, C) { B.pt(x.hl(-0.2, -0.75), C.horn.r[1]); },
  },
  plates: {
    pre(B, x, C) { const k = x.k, hs = [1.6, 2.6, 3.8, 5, 5.4, 4.6, 3.4, 2.4, 1.6], n = hs.length;
      for (const far of [1, 0]) for (let i = 0; i < n - far; i++) { const u = lerp(0.98, -0.5, (i + (far ? 0.5 : 0)) / (n - 1)), S = spinePt(x, u), h = hs[i] * k * (far ? 0.85 : 1); plate(B, S.q, S.n, h, Math.max(1, h * 0.5), far ? C.detFar : C.det); } },
    tail(B, x, C) { const T = x.tail, n = T.length, k = x.k; for (const i of [n - 1, n - 2]) { const q = T[i]; B.line([q[0], q[1] - q[2]], [q[0] - 1.6 * k, q[1] - q[2] - 3 * k], C.horn.r[1]); B.line([q[0] + 1, q[1] - q[2]], [q[0] + 0.6 * k + 1, q[1] - q[2] - 3.2 * k], C.horn.r[2]); } },
  },
  duckbill: {
    head(B, x, C) { const f = x.fk; B.cap(x.hl(-0.2, 0.55), x.hr * 0.55, x.hl(-0.2 - 2.5 * f, 0.55 + 1.25 * f), x.hr * 0.32, C.det); },
  },
  crest_biped: {
    head(B, x, C) { const f = x.fk, a = x.hl(0.95, 0.72), b = x.hl(0.35, 0.78); B.blob(a[0] + 1, a[1], x.hr * 1.0 * f, x.hr * 0.8 * f, C.detFar); B.blob(b[0], b[1], x.hr * 1.0 * f, x.hr * 0.85 * f, C.det); },
  },
  armor: {
    post(B, x, C) { if (x.k < 0.5) return; const n = Math.floor(x.c.len / (3.4 * x.k)) + 2; for (let i = 0; i < n; i++) { const t = -0.12 + i / (n - 1) * 1.2, q = lp(x.p0, x.p1, t), y = q[1] + lerp(x.r0, x.r1, t) * 0.22;
        B.p(q[0], y, C.horn.r[0]); B.p(q[0] - 1, y + 1, C.horn.r[1]); B.p(q[0], y + 1, C.horn.r[2]); if (x.k > 0.9) B.p(q[0] - 1, y + 2, C.horn.r[3]); } },
    tail(B, x, C) { const e = x.tail[x.tail.length - 1], r = 2.9 * x.k; B.blob(e[0] - r * 0.6, Math.min(e[1], -r - 0.5), r, r * 0.8, C.horn); },
    headPost(B, x, C) { B.pt(x.hl(-0.8, 0.85), C.horn.r[0]); B.pt(x.hl(-1.15, 1.1), C.horn.r[1]); B.pt(x.hl(-0.85, -0.5), C.horn.r[1]); B.pt(x.hl(-1.15, -0.75), C.horn.r[2]); },
  },
  horns: {
    head(B, x, C) { const f = x.fk, q = x.hl(-0.85, 0.75), rx = x.hr * 1.0 * f, ry = x.hr * 1.55 * f;
      B.blob(q[0], q[1], rx, ry, C.plain); B.blob(q[0] + 0.5, q[1] + 0.3, rx * 0.55, ry * 0.7, { r: [C.belly, C.belly, mix(C.belly, C.dark, 0.3), mix(C.belly, C.dark, 0.5)] });
      if (f === 1) for (let i = 0; i < 5; i++) { const a = rad(100 + i * 32); B.p(q[0] + Math.cos(a) * (rx + 0.4), q[1] - Math.sin(a) * (ry + 0.4), C.horn.r[1]); }
      const h0 = x.hl(0.3, 0.7), h1 = x.hl(0.3 + 1.3 * f + 0.6, 0.7 + 1.35 * f); B.cap([h0[0] + 1.4, h0[1]], x.hr * 0.24, [h1[0] + 1.4, h1[1] + 0.6], 0.2, { r: [C.horn.r[2], C.horn.r[2], C.horn.r[3], C.horn.r[3]] }); },
    headPost(B, x, C) { const f = x.fk, h0 = x.hl(0.3, 0.7), h1 = x.hl(0.3 + 1.3 * f + 0.6, 0.7 + 1.35 * f); B.cap(h0, x.hr * 0.28, h1, 0.2, C.horn);
      const n0 = x.hp(x.h.len * 0.72, x.h.r1 * 0.8), n1 = x.hp(x.h.len * 0.72 + 0.8 * f, x.h.r1 * 0.8 + x.hr * 0.6 * f); B.cap(n0, x.hr * 0.2, n1, 0.15, C.horn); },
  },
  raptor: {
    head(B, x, C) { const f = x.fk; B.line(x.hl(-0.3, 0.8), x.hl(-0.3 - 1.5 * f, 1.3), C.det.r[1]); B.line(x.hl(-0.6, 0.5), x.hl(-0.6 - 1.6 * f, 0.7), C.det.r[2]); B.line(x.hl(0, 0.9), x.hl(-1.0 * f, 1.7), C.det.r[0]); },
    tail(B, x, C) { const T = x.tail, e = T[T.length - 1], a = T[T.length - 2], k = x.k; B.poly([[a[0], a[1] - 1.4 * k], [e[0] - 2 * k, e[1] - 1.8 * k], [e[0] - 2.4 * k, e[1] + 1], [a[0], a[1] + 1.2]], C.det.r[1]); B.line([a[0], a[1] - 1.4 * k], [e[0] - 2 * k, e[1] - 1.8 * k], C.det.r[0]); },
    hand(B, x, C) { if (x.lie) return; const k = x.k, h = x.hand; B.line(x.aS, h, C.det.r[1]); B.line([x.aS[0] - 1, x.aS[1] + 1], [h[0] - 1.6 * k, h[1] + 0.6 * k], C.det.r[2]); B.pt(h, C.det.r[0]); },
    foot(B, x, C, p, ft) { if (x.k >= 0.9) { B.p(ft[0] + ft[2] - 1, ft[1] - 1, C.horn.r[0]); B.p(ft[0] + ft[2], ft[1] - 2, C.horn.r[1]); } },
  },
  dome: {
    headPost(B, x, C) { const f = x.fk, q = x.hl(0.05, 0.62); B.blob(q[0], q[1], x.hr * 0.9, x.hr * (0.42 + 0.26 * f), C.det);
      B.pt(x.hl(-1.05, 0.25), C.horn.r[0]); B.pt(x.hl(-1.1, -0.3), C.horn.r[1]); if (f === 1) { B.pt(x.hl(-0.8, 0.75), C.horn.r[0]); B.pt(x.hp(x.h.len * 0.7, x.h.r1 + 0.3), C.horn.r[1]); } },
  },
  longneck: {
    headPost(B, x, C) { const q = x.hl(0.25, 0.8); B.blob(q[0], q[1], x.hr * 0.62, x.hr * 0.5, C.plain); },
  },
  sail: {
    pre(B, x, C) { const k = x.k, H = 12.5 * k, n = Math.ceil(x.c.len * 2.7);
      for (let i = 0; i <= n; i++) { const u = i / n, t = lerp(1.02, -0.28, u), b = x.top(t, -1.5), h = H * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.04)), 0.55) * (0.9 + 0.1 * Math.sin(u * 23));
        const e = [b[0] + x.nrm[0] * h, b[1] + x.nrm[1] * h], st = mod(i, 6) < 2; B.line(b, e, st ? C.det.r[2] : C.det.r[1]); B.pt(e, st ? C.det.r[1] : C.det.r[0]); if (h > 3) B.pt([e[0] - x.nrm[0], e[1] - x.nrm[1]], st ? C.det.r[1] : C.det.r[0]); } },
  },
  big_biped: {
    headPost(B, x, C) { const f = x.fk, a = x.hl(0.45, 0.85); B.poly([[a[0] - 1.6 * f, a[1] + 0.6], [a[0], a[1] - 1.8 * f], [a[0] + 1.8 * f, a[1] + 0.8]], C.det.r[1]); B.pt([a[0], a[1] - 1.6 * f], C.det.r[0]); B.pt(x.hl(1.2, 0.72), C.det.r[1]); },
  },
  rex: {},
  claws: {
    handFar(B, x, C) { const h = x.hand2, k = x.k; for (const d of [0, 1.6]) B.line([h[0] + d * k, h[1]], [h[0] + (1.5 + d) * k, Math.min(-1, h[1] + 5 * k)], C.detFar.r[0]); },
    hand(B, x, C) { const h = x.hand, k = x.k; if (x.lie) { for (const d of [0, 1]) B.line([h[0], h[1] - d], [h[0] + 5 * k, h[1] - d * 2], C.det.r[d]); return; }
      [[-0.6, 5.2, 2], [1, 5.6, 1], [2.6, 4.8, 0]].forEach(([d, l, ci]) => { const e = [h[0] + (d + 1.4) * k, Math.min(-1, h[1] + l * k)]; B.line([h[0] + d * 0.5 * k, h[1]], e, C.det.r[ci]); if (k > 0.9) B.line([h[0] + d * 0.5 * k + 1, h[1]], [e[0], e[1] - 1], C.det.r[Math.min(2, ci + 1)]); }); },
    tail(B, x, C) { const T = x.tail, e = T[T.length - 1], a = T[T.length - 3] || T[0], k = x.k; B.poly([[a[0], a[1] - a[2]], [e[0] - 2.5 * k, e[1] - 2.5 * k], [e[0] - 3 * k, e[1] + 1], [a[0], a[1] + a[2]]], C.sh); B.line([a[0], a[1] - a[2]], [e[0] - 2.5 * k, e[1] - 2.5 * k], C.base); },
    head(B, x, C) { B.line(x.hl(-0.5, 0.7), x.hl(-1.6, 1.3), C.det.r[1]); B.line(x.hl(-0.8, 0.3), x.hl(-1.9, 0.5), C.det.r[2]); },
  },
  flyer: {
    head(B, x, C) { const f = x.fk; B.cap(x.hl(-0.3, 0.35), x.hr * 0.6, x.hl(-0.3 - 3.0 * f, 0.9 + 0.5 * f), 0.4, C.det); },
    post(B, x, C, p) { foldedWing(B, x, C, p); },
  },
  giant_flyer: {
    head(B, x, C) { const f = x.fk, q = x.hl(-0.1, 0.85); B.blob(q[0], q[1], x.hr * 0.8 * f + 0.6, x.hr * 0.75 * f, C.det); },
    post(B, x, C, p) { foldedWing(B, x, C, p); },
  },
};
// måtten för de vuxna. b = tvåbent, q = fyrbent, f = flygödla (tvåbent skelett + vingar). pat = mönster på ryggen.
const T = {
  tiny_biped: { kind: 'b', pat: ['back', 'det'], c: { H: 5.6, len: 4.6, r0: 2, r1: 1.6, pitch: 18, eatP: -26, tail: { len: 6, r: 1.3, up: 16, curl: -3 }, neck: { len: 2.4, r: 1.1, r1: 1, ang: 62 },
    head: { r: 1.9, len: 2.9, r1: 0.9, ang: -5, eye: [0.3, 0.25] }, leg: { tw: 1.4, th: 1.7, w: 1, foot: 2, s: 1, gap: 2 }, arm: { len: 1.6, r: 0.4, ang: -50 }, sk: 4 } },
  beak_small: { kind: 'b', pat: ['back', 'dark'], c: { H: 4.8, len: 5, r0: 2.7, r1: 2.3, pitch: 16, eatP: -26, tail: { len: 5.5, r: 1.9, up: 8, curl: -3 }, neck: { len: 1.6, r: 1.9, ang: 45 },
    head: { r: 2.6, len: 2.8, r1: 1.1, ang: -8, drop: 0.6, beak: 1.4, eye: [0.25, 0.3] }, leg: { tw: 1.7, th: 1.7, w: 1, foot: 2, s: 1, gap: 2 }, arm: { len: 1.8, r: 0.4, ang: -60 }, sk: 5 } },
  ostrich: { kind: 'b', c: { H: 9, len: 6.5, r0: 3.1, r1: 2.5, pitch: 8, eatP: -18, tail: { len: 7.5, r: 1.9, up: 14, curl: -2 }, neck: { len: 6.5, r: 1.3, r1: 1.1, ang: 70, str: 1.4 },
    head: { r: 1.9, len: 3.3, r1: 0.8, ang: -5, beak: 1.5, eye: [0.2, 0.2] }, leg: { tw: 2.1, th: 2.6, w: 1, foot: 3, s: 2, gap: 2 }, arm: { len: 3, r: 0.5, ang: -70 }, sk: 7 } },
  raptor: { kind: 'b', pat: ['stripes', 'dark', 4], c: { H: 7.6, len: 7, r0: 2.9, r1: 2.4, pitch: 8, eatP: -22, tail: { len: 9, r: 1.7, up: 12, curl: 0, wag: 0.09 }, neck: { len: 3.4, r: 1.7, r1: 1.5, ang: 58 },
    head: { r: 2.4, len: 4.8, r1: 1.1, ang: -6, eye: [0.25, 0.25] }, leg: { tw: 2.1, th: 2.5, w: 1, foot: 3, s: 2, gap: 2 }, arm: { len: 2.6, r: 0.5, ang: -30 }, sk: 8 } },
  dome: { kind: 'b', pat: ['back', 'dark'], c: { H: 7.2, len: 6.6, r0: 3.1, r1: 2.6, pitch: 16, eatP: -26, tail: { len: 8, r: 2.1, up: 6, curl: -2 }, neck: { len: 2.8, r: 1.9, r1: 1.7, ang: 58 },
    head: { r: 2.6, len: 3.5, r1: 1.2, ang: -10, drop: 0.4, eye: [0.35, 0.05] }, leg: { tw: 2.2, th: 2.6, w: 1, foot: 3, s: 2, gap: 2 }, arm: { len: 2.2, r: 0.5, ang: -60 }, sk: 7 } },
  duckbill: { kind: 'b', pat: ['back', 'dark'], c: { H: 10.5, len: 11, r0: 5, r1: 4, pitch: 6, eatP: -14, tail: { len: 12, r: 3.4, up: 6, curl: -1.5 }, neck: { len: 6, r: 2.4, r1: 2.1, ang: 58 },
    head: { r: 2.9, len: 5.8, r1: 1.5, ang: -10, drop: 0.5, beak: 2, eye: [0.25, 0.25], es: 1 }, leg: { tw: 3.2, th: 3.8, w: 2, foot: 4, s: 2, gap: 3 }, arm: { len: 8.5, r: 1, ang: -80 }, sk: 12 } },
  crest_biped: { kind: 'b', pat: ['spots', 'dark', 2], c: { H: 11, len: 9.5, r0: 4.1, r1: 3.4, pitch: 10, eatP: -22, tail: { len: 12, r: 2.8, up: 9, curl: -1.5 }, neck: { len: 5.2, r: 2.1, r1: 1.9, ang: 55 },
    head: { r: 2.9, len: 6.2, r1: 1.5, ang: -6, eye: [0.2, 0.2], es: 1, teeth: 1 }, leg: { tw: 2.9, th: 3.6, w: 2, foot: 4, s: 2, gap: 3 }, arm: { len: 3.4, r: 0.7, ang: -50 }, sk: 11 } },
  big_biped: { kind: 'b', pat: ['stripes', 'det', 4], c: { H: 13.5, len: 12.5, r0: 5.4, r1: 4.6, pitch: 10, eatP: -20, tail: { len: 15, r: 3.9, up: 8, curl: -1.2 }, neck: { len: 4.6, r: 3.3, r1: 3.1, ang: 48 },
    head: { r: 4.1, len: 8.2, r1: 2.5, ang: -6, eye: [0.25, 0.3], es: 1, teeth: 1 }, leg: { tw: 4, th: 5, w: 3, foot: 6, fh: 2, s: 3, gap: 4 }, arm: { len: 3.6, r: 0.8, ang: -50 }, sk: 14 } },
  rex: { kind: 'b', pat: ['stripes', 'det', 5], c: { H: 17, len: 14.5, r0: 7.4, r1: 6.4, pitch: 12, eatP: -18, tail: { len: 17, r: 5.3, up: 6, curl: -1, wag: 0.09 }, neck: { len: 5, r: 4.8, r1: 4.8, ang: 46 },
    head: { r: 5.8, len: 11, r1: 3.8, ang: -5, jaw: 0.68, eye: [0.2, 0.38], es: 1, teeth: 1, brow: 1 }, leg: { tw: 5.4, th: 6.8, w: 4, foot: 8, fh: 2, s: 3, gap: 5 }, arm: { len: 3, r: 0.7, ang: -35 }, sk: 17 } },
  sail: { kind: 'b', pat: ['spots', 'dark', 6], c: { H: 14.5, len: 16.5, r0: 5.8, r1: 4.8, pitch: 5, eatP: -16, tail: { len: 18, r: 4.4, up: 6, curl: -1, wag: 0.09 }, neck: { len: 7, r: 3.2, r1: 2.8, ang: 38 },
    head: { r: 3.4, len: 11, r1: 1.7, ang: -8, eye: [0.25, 0.3], es: 1, teeth: 1 }, leg: { tw: 4.4, th: 5.4, w: 3, foot: 6, fh: 2, s: 3, gap: 4 }, arm: { len: 4.6, r: 0.9, ang: -55 }, sk: 16 } },
  claws: { kind: 'b', pat: ['stripes', 'dark', 4], c: { H: 11, len: 10.5, r0: 5.6, r1: 4, pitch: 36, eatP: -34, tail: { len: 8.5, r: 3.2, up: -6, curl: 3 }, neck: { len: 8, r: 1.9, r1: 1.6, ang: 74 },
    head: { r: 2.4, len: 3.9, r1: 1, ang: -6, beak: 1.5, eye: [0.2, 0.2] }, leg: { tw: 3.4, th: 4.2, w: 2, foot: 4, s: 2, gap: 3 }, arm: { len: 6, r: 1.1, ang: -38 }, sk: 10 } },
  frill_quad: { kind: 'q', c: { Hr: 3.8, Hf: 3.6, len: 8.5, r0: 3.7, r1: 3.4, tail: { len: 6, r: 2.3, up: -14, curl: 4 }, neck: { len: 2.2, r: 2.4, ang: 8 },
    head: { r: 2.9, len: 4.4, r1: 1.3, ang: -16, drop: 0.6, beak: 1.7, eye: [0.3, 0.2] }, leg: { w: 2, off: 2, s: 1 }, sk: 9 } },
  plates: { kind: 'q', c: { Hr: 7, Hf: 4.8, len: 13, r0: 5.6, r1: 4.2, tail: { len: 12, r: 2.8, up: -4, curl: 2 }, neck: { len: 4.5, r: 2.1, r1: 1.8, ang: -16, fy: -0.1 },
    head: { r: 2.1, len: 3.9, r1: 1.1, ang: -14, eye: [0.2, 0.2] }, leg: { w: 3, off: 2, s: 2, thigh: 3.2 }, sk: 13 } },
  armor: { kind: 'q', pat: ['armor'], c: { Hr: 3.8, Hf: 3.6, len: 14.5, r0: 5.4, r1: 5, tail: { len: 9, r: 2.2, r1: 1.2, up: 2, curl: 1 }, neck: { len: 2.2, r: 2.6, ang: -4, fy: 0 },
    head: { r: 2.9, len: 3.7, r1: 1.7, ang: -10, beak: 1.2, eye: [0.25, 0.2] }, leg: { w: 3, off: 2, s: 1 }, sk: 14 } },
  horns: { kind: 'q', c: { Hr: 7, Hf: 6.4, len: 13.5, r0: 7, r1: 6.4, tail: { len: 9.5, r: 3.4, up: -22, curl: 5 }, neck: { len: 3, r: 4, ang: 4, fy: 0.15 },
    head: { r: 4.3, len: 8, r1: 2, ang: -17, drop: 1, beak: 2.4, eye: [0.3, 0.2], es: 1 }, leg: { w: 4, off: 3, s: 2 }, sk: 16 } },
  longneck: { kind: 'q', pat: ['spots', 'det', 8], c: { Hr: 10, Hf: 12.5, len: 15, r0: 7, r1: 7.4, dip: 0, tail: { len: 17, r: 3.8, up: -26, curl: 4, at: -0.1 }, neck: { len: 27, r: 3.6, r1: 2.1, ang: 68, fx: 0.25, fy: 0.55, str: 1 },
    head: { r: 2.8, len: 4.8, r1: 1.7, ang: -6, eat: 50, eye: [0.25, 0.1], es: 1 }, leg: { w: 4, off: 3, s: 2 }, sk: 17 } },
  flyer: { kind: 'f', c: { H: 3.4, len: 5, r0: 2.3, r1: 2, pitch: 34, eatP: -30, tail: { len: 2, r: 1, up: -20 }, neck: { len: 4, r: 1.3, r1: 1.1, ang: 70 },
    head: { r: 1.9, len: 7.5, r1: 0.6, ang: -8, jaw: 0.45, eye: [0.2, 0.15] }, leg: { tw: 1.2, th: 1.4, w: 1, foot: 2, s: 1, gap: 1 }, wing: { span: 11, alt: 5, fold: 7 }, sk: 5 } },
  // havsödlorna (kind 's'): H = kroppens mitt över marken, fl = fenornas längd (f fram, r bak) och bredd, jump = hopphöjd
  fish_swim: { kind: 's', pat: ['back', 'det'], c: { H: 4, len: 11, r0: 3.4, r1: 3.6, tail: { len: 7, r: 2.2, r1: 0.9, up: -4, curl: 1.5, wag: 0.12 }, neck: { len: 1.6, r: 3, r1: 2.8, ang: 12 },
    head: { r: 2.8, len: 7.2, r1: 0.8, ang: -4, jaw: 0.5, eye: [0.35, 0.3], es: 2 }, fl: { f: 4.2, r: 2.8, w: 1 }, jump: 1.1, sk: 9 } },
  neck_swim: { kind: 's', pat: ['spots', 'dark', 3], c: { H: 5.5, len: 13, r0: 5, r1: 4.6, tail: { len: 6, r: 2.6, r1: 0.7, up: -2, curl: 1 }, neck: { len: 17, r: 2.2, r1: 1.5, ang: 58, str: 1.1 },
    head: { r: 2.3, len: 4.2, r1: 1, ang: -8, jaw: 0.5, eye: [0.25, 0.25], es: 1, teeth: 1 }, fl: { f: 8.5, r: 7, w: 1.6 }, jump: 1.2, sk: 13 } },
  croc_swim: { kind: 's', pat: ['back', 'dark'], c: { H: 7.2, len: 20, r0: 6.8, r1: 6.4, tail: { len: 16, r: 4.8, r1: 1.2, up: -2, curl: 0.5, wag: 0.08 }, neck: { len: 3.2, r: 5, r1: 4.6, ang: 18 },
    head: { r: 5, len: 13, r1: 2.4, ang: -3, jaw: 0.66, eye: [0.25, 0.4], es: 1, teeth: 1, brow: 1 }, fl: { f: 7.5, r: 6, w: 2 }, jump: 1.3, sk: 19 } },
  giant_flyer: { kind: 'f', c: { H: 7.5, len: 8, r0: 3.7, r1: 3.2, pitch: 38, eatP: -34, tail: { len: 2.5, r: 1.2, up: -20 }, neck: { len: 12, r: 1.7, r1: 1.5, ang: 78, str: 1.1 },
    head: { r: 2.6, len: 13.5, r1: 0.7, ang: -10, jaw: 0.45, eye: [0.2, 0.15], es: 1 }, leg: { tw: 1.8, th: 2.4, w: 1, foot: 3, s: 2, gap: 2 }, wing: { span: 17, alt: 9, fold: 12 }, sk: 9 } },
};
const NOSCALE = new Set(['pitch', 'eatP', 'ang', 'up', 'curl', 'eat', 'wag', 'lieAng', 'open', 'jaw', 'teeth', 'es', 'brow', 'str', 'at', 'fx', 'fy', 'k', 'fk', 'jump']);
function scale(c, k) { const o = {}; for (const key in c) { const v = c[key];
  o[key] = typeof v === 'number' ? (NOSCALE.has(key) ? v : v * k) : Array.isArray(v) ? v.slice() : (v && typeof v === 'object') ? scale(v, k) : v; } return o; }
const BK = 0.56;
function cfgOf(body, baby, ks) {
  return cached('dino-cfg|' + body + '|' + (baby ? 1 : 0) + '|' + (ks || 0), () => {
    const a = T[body].c;
    if (!baby) { const c = scale(a, ks || 1); c.k = ks || 1; c.fk = 1; if (ks) c.head.es = 2; return c; }
    const s = (ks || 1) * BK, c = scale(a, s); c.k = s; c.fk = 0.6;
    const h = c.head, ah = a.head, m = ks || 1;
    h.r = Math.max(2 * m, ah.r * 0.8 * m); h.len = Math.max(h.r * 0.95, ah.len * 0.5 * m); h.r1 = Math.max(0.9 * m, ah.r1 * 0.82 * m); h.teeth = 0; h.brow = 0;
    if (ah.beak) h.beak = Math.max(1, ah.beak * 0.6 * m); if (ah.drop) h.drop = ah.drop * 0.6 * m;
    h.es = h.r >= 2.3 ? 2 : 1; h.eye = [0.15, 0.1];
    c.neck.len = Math.max(1, a.neck.len * 0.34 * m); c.neck.r = Math.max(c.neck.r, h.r * 0.55); c.neck.r1 = Math.max(c.neck.r1 ?? c.neck.r, h.r * 0.5);
    c.tail.len = a.tail.len * 0.42 * m; c.tail.r = Math.max(1 * m, c.tail.r);
    for (const key of ['H', 'Hr', 'Hf']) if (a[key] != null) c[key] = Math.max(1.6 * m, a[key] * 0.42 * m);
    c.r0 = Math.max(1.6 * m, a.r0 * 0.64 * m); c.r1 = Math.max(1.4 * m, a.r1 * 0.64 * m);
    if (c.arm) c.arm.len = Math.max(1.2 * m, a.arm.len * 0.45 * m);
    if (c.wing) { c.wing.span = a.wing.span * 0.5 * m; c.wing.fold = a.wing.fold * 0.5 * m; c.wing.alt = Math.max(3, a.wing.alt * 0.6) * m; }
    c.sk = Math.max(3, a.sk * 0.62) * m;
    return c; });
}
function drawDino(B, art, baby, p, mut, ks) {
  const sp = SPECIES[art], t = T[sp.body] || T.tiny_biped, c = cfgOf(T[sp.body] ? sp.body : 'tiny_biped', baby, ks), C = makeColors(sp.col, mut, t.pat), f = F[sp.body] || {};
  if (t.kind === 'q') return quad(B, c, p, C, f);
  if (t.kind === 's') return swimmer(B, c, p, C, f);
  if (t.kind === 'f' && p.fly >= 0) return flying(B, c, p, C, f);
  return biped(B, c, p, C, f);
}

/* ===================================================  mått och bilder  ============================================== */
function measure(art, baby) {
  let x0 = 0, x1 = 0, y0 = -1;
  for (const a in ANIMS) for (let f = 0; f < ANIMS[a]; f++) { const B = Buf(); drawDino(B, art, baby, poseOf(a, f, T[SPECIES[art].body].kind === 'f', T[SPECIES[art].body].kind === 's'), null);
    const b = B.bounds(); if (!b) continue; x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1); y0 = Math.min(y0, b.y0); }
  const half = Math.max(-x0, x1 + 1) + 2, footY = -y0 + 2;
  return { w: half * 2, h: footY + 3, footY };
}
export const DINO_META = {};
// sink = hur många bildpunkter av en havsödla som ligger under vattenytan (motorn klipper bort dem i vattnet)
const sinkOf = (art, baby) => { const t = T[SPECIES[art].body]; if (t.kind !== 's') return 0; const c = cfgOf(SPECIES[art].body, baby); return Math.max(2, R(Math.max(c.H, c.r0 + 0.5) - c.r0 * 0.2)); };
for (const art in SPECIES) { const a = measure(art, false), b = measure(art, true); DINO_META[art] = { w: a.w, h: a.h, footY: a.footY, babyW: b.w, babyH: b.h, babyFootY: b.footY, sink: sinkOf(art, false), babySink: sinkOf(art, true) }; }

function compose(P, S) { const c = S ? S.canvas() : Object.assign(document.createElement('canvas'), { width: P.w, height: P.h }); c.getContext('2d').drawImage(P.canvas(), 0, 0); return c; }
function toPix(B, w, h, ox, oy) { const P = Pix(w, h); for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) { const v = B.d[y * B.w + x]; if (v >= 0) P.px(x - B.ox + ox, y - B.oy + oy, v); } return P; }

export function dinoFrame(art, { baby = false, anim = 'idle', frame = 0, mut = null } = {}) {
  if (!SPECIES[art]) art = 'compy'; if (!ANIMS[anim]) anim = 'idle'; if (mut && !MUT[mut]) mut = null;
  const n = ANIMS[anim]; frame = (((frame | 0) % n) + n) % n; baby = !!baby;
  return cached(`dino|${art}|${baby ? 1 : 0}|${anim}|${frame}|${mut || ''}`, () => {
    const M = DINO_META[art], w = baby ? M.babyW : M.w, h = baby ? M.babyH : M.h, fy = baby ? M.babyFootY : M.footY, ox = w >> 1;
    const kind = T[SPECIES[art].body].kind, p = poseOf(anim, frame, kind === 'f', kind === 's'), B = Buf();
    drawDino(B, art, baby, p, mut);
    const P = toPix(B, w, h, ox, fy); P.kontur();
    const c = cfgOf(SPECIES[art].body, baby), b = B.bounds(), S = Pix(w, h);
    let rx = c.sk * (p.lie ? 1.15 : 1) - (p.hop || 0) * 0.5; if (p.fly >= 0) rx *= 0.75;
    const cx = b ? (b.x0 + b.x1) / 2 * (p.lie ? 0.7 : 0.35) : 0;
    S.skugga(ox + R(cx), fy - 1, Math.max(2, R(rx)), rx >= 9 ? 2 : 1, 0.28);
    return compose(P, S); });
}

// porträtt 24×24: huvud och axlar, ritat i egen storlek (inte förstorat)
const ICON_OFF = { fish_swim: [1, 2], neck_swim: [0, 1], croc_swim: [3, 2], plates: [-4, 0], armor: [-2, 1], horns: [-3, 3], frill_quad: [-2, 2], duckbill: [-3, 2], flyer: [0, 1], giant_flyer: [3, 1], sail: [3, 0], rex: [2, 1], big_biped: [2, 1], crest_biped: [2, 2], raptor: [1, 1], longneck: [0, 1], dome: [0, 2] };
const ICON_R = { fish_swim: 4, neck_swim: 4, croc_swim: 4.6, plates: 3, armor: 4.4, flyer: 4, giant_flyer: 3.6, sail: 4.4, horns: 4, rex: 5.4, big_biped: 5.2, raptor: 5.2, crest_biped: 5, duckbill: 5, frill_quad: 5 };
export function dinoIcon(art, mut = null) {
  if (!SPECIES[art]) art = 'compy'; if (mut && !MUT[mut]) mut = null;
  return cached(`dinoicon|${art}|${mut || ''}`, () => {
    const body = SPECIES[art].body, ks = (ICON_R[body] || 5.8) / T[body].c.head.r, p = poseOf('idle', 0, false), off = ICON_OFF[body] || [0, 0]; p.icon = 1;
    const dry = drawDino(Buf(1, 1, 0, 0), art, false, p, mut, ks), hd = dry.hd;
    const B = Buf(24, 24, R(10 - hd[0] - off[0]), R(11 - hd[1] + off[1]));
    drawDino(B, art, false, p, mut, ks);
    const P = Pix(24, 24); for (let i = 0; i < 576; i++) if (B.d[i] >= 0) P.px(i % 24, (i / 24) | 0, B.d[i]);
    P.kontur(); return P.canvas(); });
}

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
const Q_SMALL = ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'], Q_BIG = ['..####..', '.##..##.', '##....##', '.....##.', '....##..', '...##...', '...##...', '........', '...##...', '...##...'];
const CRACKS = [
  [[[7, 3], [8, 5], [7, 6], [9, 8]]],
  [[[7, 3], [8, 5], [7, 6], [9, 8], [8, 10], [10, 11]], [[7, 6], [5, 7], [4, 9]]],
  [[[7, 3], [8, 5], [7, 6], [9, 8], [8, 10], [10, 11], [11, 13]], [[7, 6], [5, 7], [4, 9], [5, 11]], [[3, 10], [4, 9]], [[10, 11], [12, 10], [13, 11]], [[8, 10], [6, 12], [7, 14]]],
];
function eggColors(kind, mut) {
  if (kind === 'fire') return { shell: 0x8c3a2e, dark: 0x3a1a1e, spots: [0xf6d050, 0xf6a040, 0xe8604c], glow: 0xffb060, glow2: 0xf6a040 };
  if (kind === 'winter') return { shell: 0xe6f0fa, dark: 0x5a74a8, spots: [0xffffff, 0x8ad8f8, 0x5a90dc], glow: 0xbfeaff, glow2: 0x8ad8f8 };
  if (kind === 'mutant') return { shell: 0x8a5cc0, dark: 0x3c2466, spots: [0x86e05a, 0x5cc04a, 0xc8ff8a], glow: 0xd8ff8a, glow2: 0x86e05a };
  if (kind === 'mystery' || !SPECIES[kind]) return { shell: 0xfff4dc, dark: 0xb89868, spots: [0xa874d0, 0xe8604c, 0x5a90dc, 0x67a63e, 0xf6d050], q: 1, glow: mut ? 0xd8ff8a : 0, glow2: 0x86e05a };
  const c = SPECIES[kind].col;
  return { shell: mix(c[2], CREAM, 0.4), dark: mix(c[1], 0x9c7a48, 0.5), spots: mut ? [0xa874d0, 0x86e05a, c[0]] : [c[0], c[3], c[1]], glow: mut ? 0xd8ff8a : 0, glow2: 0x86e05a };
}
function eggPix(kind, crack, mut, big) {
  const S = big ? 2 : 1, W = 16 * S, H = 20 * S, P = Pix(W, H), E = eggColors(kind, mut);
  const cx = W / 2 - 0.5, cy = big ? 20 : 10, rx = big ? 11.4 : 5.6, ry = big ? 15 : 7.4;
  const sh = [mix(E.shell, 0xffffff, 0.55), E.shell, mix(E.shell, E.dark, 0.38), mix(E.shell, E.dark, 0.7)];
  const rnd = rng(hash(kind.length, kind.charCodeAt(0), kind.charCodeAt(kind.length - 1)) * 1e6 | 0), spots = [];
  const ns = E.q ? (big ? 9 : 6) : kind === 'mutant' || kind === 'winter' || kind === 'fire' ? (big ? 9 : 6) : (big ? 12 : 7);
  for (let i = 0; i < ns; i++) spots.push([cx + (rnd() * 2 - 1) * rx * 0.85, cy + (rnd() * 2 - 1) * ry * 0.85, (0.7 + rnd() * 0.9) * S * (kind === 'mutant' ? 1.4 : 1), E.spots[i % E.spots.length]]);
  const tones = (c, s) => s < -0.5 ? mix(c, 0xffffff, 0.4) : s < 0.28 ? c : s < 0.68 ? mix(c, E.dark, 0.35) : mix(c, E.dark, 0.6);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ny = (y - cy) / ry; if (Math.abs(ny) > 1) continue; const re = rx * (1 + 0.17 * ny) * Math.sqrt(1 - ny * ny), nx = (x - cx) / (re + 0.01); if (Math.abs(x - cx) > re + 0.25) continue;
    const s = ny * 0.62 + nx * 0.55; let c = s < -0.62 ? sh[0] : s < 0.25 ? sh[1] : s < 0.66 ? sh[2] : sh[3];
    if (E.q) { const G = big ? Q_BIG : Q_SMALL, gx = x - R(cx - G[0].length / 2 + 0.5), gy = y - R(cy - G.length / 2 - (big ? 0 : 0.5)); if (G[gy] && G[gy][gx] === '#') c = tones(0xa874d0, s); }
    for (const q of spots) { const ddx = x - q[0], ddy = y - q[1]; if (ddx * ddx + ddy * ddy <= q[2] * q[2] && !(E.q && Math.abs(x - cx) < 3.2 * S && Math.abs(y - cy) < 4.2 * S)) c = tones(q[3], s); }
    P.px(x, y, c); }
  // glansen uppe till vänster
  P.px(cx - rx * 0.42, cy - ry * 0.62, 0xffffff); if (big) { P.px(cx - rx * 0.42 + 1, cy - ry * 0.62, 0xffffff); P.px(cx - rx * 0.42, cy - ry * 0.62 + 1, 0xffffff); P.px(cx - rx * 0.55, cy - ry * 0.42, 0xffffff); }
  // sprickor
  const lvl = E.glow ? Math.min(3, crack + 1) : crack, cc = E.glow || mix(E.dark, INK, 0.55);
  if (lvl > 0) { const set = CRACKS[lvl - 1], inside = (x, y) => { const v = P.get(R(x), R(y)); return v >= 0; };
    const seg = (a, b) => { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) || 1; for (let i = 0; i <= n; i++) { const x = R(a[0] + (b[0] - a[0]) * i / n), y = R(a[1] + (b[1] - a[1]) * i / n); if (!inside(x, y)) continue;
      if (E.glow && big) for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = P.get(x + ex, y + ey); if (v >= 0 && v !== cc) P.px(x + ex, y + ey, mix(v, E.glow2, 0.45)); }
      P.px(x, y, cc); } };
    for (const line of set) { let pts = line.map((q) => [q[0] * S + (big ? 0 : 0), q[1] * S + (big ? 1 : 0)]);
      if (big) { const o = []; pts.forEach((q, i) => { o.push(q); if (i < pts.length - 1) { const m = lp(q, pts[i + 1], 0.5), j = hash(q[0], q[1], i) < 0.5 ? -1.5 : 1.5; o.push([m[0] + j, m[1] - j * 0.4]); } }); pts = o; }
      for (let i = 0; i < pts.length - 1; i++) seg(pts[i], pts[i + 1]); }
    if (crack >= 3) { const hole = mix(E.dark, INK, 0.75); for (const [hx, hy] of [[9, 5], [10, 5], [10, 6], [9, 6], [11, 6]]) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) if (inside(hx * S + i, hy * S + j + (big ? 1 : 0))) P.px(hx * S + i, hy * S + j + (big ? 1 : 0), hole);
      if (big) { P.px(17, 11, hole); P.px(24, 12, hole); P.px(23, 14, hole); } } }
  P.kontur();
  const Sh = Pix(W, H); Sh.skugga(R(cx), R(cy + ry) + (big ? 1 : 0), big ? 10 : 5, big ? 2 : 1, 0.28);
  return compose(P, Sh);
}
const eggArgs = (kind, o) => [SPECIES[kind] || kind === 'mutant' || kind === 'winter' || kind === 'fire' ? kind : 'mystery', Math.max(0, Math.min(3, (o && o.crack) | 0)), !!(o && o.mut)];
export function eggCanvas(kind, { crack = 0, mut = false } = {}) { const [k, c, m] = eggArgs(kind, { crack, mut }); return cached(`egg|${k}|${c}|${m ? 1 : 0}`, () => eggPix(k, c, m, false)); }
export function eggBig(kind, { crack = 0, mut = false } = {}) { const [k, c, m] = eggArgs(kind, { crack, mut }); return cached(`eggbig|${k}|${c}|${m ? 1 : 0}`, () => eggPix(k, c, m, true)); }

const BITS = [
  ['..##...', '.####..', '######.', '.#####.', '..###..', '...#...'],
  ['##.....', '####...', '.####..', '.#####.', '..####.', '...##..'],
  ['...##.', '.####.', '######', '#####.', '.##...'],
  ['.#...', '###..', '####.', '.####', '..##.'],
  ['..#.', '.###', '####', '.##.'],
  ['##.', '###', '.##'],
];
export function shellBits(kind) {
  const k = SPECIES[kind] || kind === 'mutant' ? kind : 'mystery';
  return cached(`shell|${k}`, () => { const E = eggColors(k, false), hi = mix(E.shell, 0xffffff, 0.55), sh = mix(E.shell, E.dark, 0.38), dk = mix(E.shell, E.dark, 0.7);
    return BITS.map((rows, n) => { const w = rows[0].length + 2, h = rows.length + 2, P = Pix(w, h);
      rows.forEach((s, y) => { for (let x = 0; x < s.length; x++) if (s[x] === '#') { const t = y / rows.length + x / s.length * 0.5; P.px(x + 1, y + 1, t < 0.35 ? hi : t < 0.85 ? E.shell : t < 1.1 ? sh : dk); } });
      if (rows.length > 3) { const sx = 1 + (rows[0].length >> 1), sy = 1 + (rows.length >> 1); if (P.get(sx, sy) >= 0) P.px(sx, sy, E.spots[n % E.spots.length]); if (rows.length > 4 && P.get(sx - 1, sy) >= 0) P.px(sx - 1, sy, E.spots[n % E.spots.length]); }
      P.kontur(); return P.canvas(); }); });
}
