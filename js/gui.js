// Gränssnittet ritat i canvas i UI-pixlar (heltalsskala). Omedelbart läge: varje bildruta ritas allt om och knapparna
// registrerar sina träffytor. Utseendet (pergament, trä, djungelblad) kommer från js/art/ui.js.
import { panel as artPanel, icon as artIcon, emote as artEmote, drawText, textW } from './art/ui.js';
import { play } from './sound.js';

export const C = {
  ink: '#3a2418', ink2: '#5a3a26', paper: '#fff4dc', paper2: '#f2e0b8', paper3: '#e0c890', wood: '#c98e52', wood2: '#7c4a2a',
  cream: '#fff8ec', gold: '#f6d050', red: '#c23e3a', green: '#4c8a36', green2: '#86c04a', blue: '#3d6cb8', grey: '#8a8278',
  dark: '#2a1c1e', shade: 'rgba(30,26,20,0.55)', amber: '#e89a30',
};

// ---------- text ----------
export const tw = (s, big = false) => textW(String(s), big);
export function text(ctx, s, x, y, o = {}) {
  s = String(s);
  const w = tw(s, o.big);
  const x0 = Math.round(o.align === 'center' ? x - (w >> 1) : o.align === 'right' ? x - w : x);
  drawText(ctx, s, x0, Math.round(y), { color: o.color || C.ink, big: !!o.big, shadow: o.shadow || null });
  return w;
}
export function wrap(s, maxW, big = false) {
  const out = []; let line = '';
  for (const part of String(s).split('\n')) {
    for (const w of part.split(/\s+/)) {
      const cand = line ? line + ' ' + w : w;
      if (tw(cand, big) <= maxW || !line) line = cand; else { out.push(line); line = w; }
    }
    out.push(line); line = '';
  }
  return out;
}
export function fit(s, maxW, big = false) {
  s = String(s);
  if (tw(s, big) <= maxW) return s;
  while (s.length > 1 && tw(s + '..', big) > maxW) s = s.slice(0, -1);
  return s + '..';
}
export const LH = { s: 10, b: 13 };
export function para(ctx, s, x, y, maxW, o = {}) {
  const lines = wrap(s, maxW, o.big), lh = o.lh || (o.big ? LH.b : LH.s);
  lines.forEach((l, i) => text(ctx, l, o.align === 'center' ? x + (maxW >> 1) : x, y + i * lh, o));
  return lines.length * lh;
}

// ---------- 9-delade bilder ----------
export function nine(ctx, name, x, y, w, h) {
  const def = artPanel(name), im = def?.img;
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (!im) { ctx.fillStyle = C.ink; ctx.fillRect(x, y, w, h); ctx.fillStyle = C.paper; ctx.fillRect(x + 1, y + 1, w - 2, h - 2); return; }
  const iw = im.width, ih = im.height, s0 = def.slice || 6;
  const sx = Math.min(s0, Math.floor((iw - 1) / 2)), sy = Math.min(s0, Math.floor((ih - 1) / 2));
  const mw = iw - 2 * sx, mh = ih - 2 * sy, cw = Math.max(0, w - 2 * sx), ch = Math.max(0, h - 2 * sy);
  ctx.drawImage(im, 0, 0, sx, sy, x, y, sx, sy);
  ctx.drawImage(im, iw - sx, 0, sx, sy, x + w - sx, y, sx, sy);
  ctx.drawImage(im, 0, ih - sy, sx, sy, x, y + h - sy, sx, sy);
  ctx.drawImage(im, iw - sx, ih - sy, sx, sy, x + w - sx, y + h - sy, sx, sy);
  if (cw) { tile(ctx, im, sx, 0, mw, sy, x + sx, y, cw, sy, 'x'); tile(ctx, im, sx, ih - sy, mw, sy, x + sx, y + h - sy, cw, sy, 'x'); }
  if (ch) { tile(ctx, im, 0, sy, sx, mh, x, y + sy, sx, ch, 'y'); tile(ctx, im, iw - sx, sy, sx, mh, x + w - sx, y + sy, sx, ch, 'y'); }
  if (cw && ch) tile(ctx, im, sx, sy, mw, mh, x + sx, y + sy, cw, ch, 'xy');
}
// mitten och kanterna upprepas i hela bildpunkter (aldrig utdragna, så att pixlarna behåller sin storlek)
function tile(ctx, im, sx, sy, sw, sh, dx, dy, dw, dh, ax) {
  if (sw <= 0 || sh <= 0) return;
  for (let y = 0; y < dh; y += (ax.includes('y') ? sh : dh)) for (let x = 0; x < dw; x += (ax.includes('x') ? sw : dw)) {
    const w = ax.includes('x') ? Math.min(sw, dw - x) : dw, h = ax.includes('y') ? Math.min(sh, dh - y) : dh;
    ctx.drawImage(im, sx, sy, ax.includes('x') ? w : sw, ax.includes('y') ? h : sh, dx + x, dy + y, w, h);
  }
}
export function icon(ctx, name, x, y) {
  const im = artIcon(name);
  if (!im) { ctx.fillStyle = C.grey; ctx.fillRect(Math.round(x) + 3, Math.round(y) + 3, 10, 10); return; }
  ctx.drawImage(im, Math.round(x), Math.round(y));
}
export function emote(ctx, name, x, y) { const im = artEmote(name); if (im) ctx.drawImage(im, Math.round(x), Math.round(y)); }
export function img(ctx, c, x, y, z = 1) { if (c) ctx.drawImage(c, Math.round(x), Math.round(y), c.width * z, c.height * z); }

// ---------- träffytor ----------
let regions = [], down = null, scrolls = new Map(), clipStack = [];
export const ui = {
  W: 480, H: 240, S: 4, safeL: 0, safeR: 0, safeB: 0, t: 0,
  begin() { regions = []; clipStack = []; },
  hit(x, y, w, h, f, opt = {}) {
    const cl = clipStack[clipStack.length - 1];
    if (cl) { const x0 = Math.max(x, cl[0]), y0 = Math.max(y, cl[1]), x1 = Math.min(x + w, cl[0] + cl[2]), y1 = Math.min(y + h, cl[1] + cl[3]); if (x1 <= x0 || y1 <= y0) return; x = x0; y = y0; w = x1 - x0; h = y1 - y0; }
    regions.push({ x, y, w, h, f, opt });
  },
  block(x = 0, y = 0, w = ui.W, h = ui.H, f = null) { regions.push({ x, y, w, h, f: f || (() => {}), opt: { sound: false, block: true } }); },
  find(px, py) { for (let i = regions.length - 1; i >= 0; i--) { const r = regions[i]; if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return r; } return null; },
  pointerDown(px, py) { down = ui.find(px, py); return down; },
  tap(px, py) {
    const r = ui.find(px, py);
    if (!r) return false;
    if (r.opt.sound !== false && !r.opt.block) play(r.opt.sound || 'click');
    r.f(px, py);
    return true;
  },
  scroll(id, x, y, w, h, contentH) {
    let s = scrolls.get(id); if (!s) { s = { y: 0, x, y0: y, w, h, max: 0 }; scrolls.set(id, s); }
    Object.assign(s, { x, y0: y, w, h, max: Math.max(0, contentH - h), live: true });
    s.y = Math.max(0, Math.min(s.max, s.y));
    return s;
  },
  scrollAt(px, py) { for (const s of scrolls.values()) if (s.max > 0 && s.live && px >= s.x && px < s.x + s.w && py >= s.y0 && py < s.y0 + s.h) return s; return null; },
  markScrolls() { for (const s of scrolls.values()) s.live = false; },
  resetScroll(id) { const s = scrolls.get(id); if (s) s.y = 0; },
  clip(ctx, x, y, w, h) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); clipStack.push([x, y, w, h]); },
  unclip(ctx) { ctx.restore(); clipStack.pop(); },
  // guiden pekar på en knapp: registrerade ytor med namn
  named: new Map(),
};
export const isDown = (x, y, w, h) => !!(down && down.x === x && down.y === y && down.w === w && down.h === h);

// ---------- knappar ----------
// button(ctx, x, y, w, h, label, onTap, { color: green|yellow|red|blue, icon, big, disabled, sub, name })
export function button(ctx, x, y, w, h, label, onTap, o = {}) {
  const color = o.color || 'yellow';
  const pressed = isDown(x, y, w, h);
  nine(ctx, `btn_${color}${pressed ? '_down' : ''}`, x, y, w, h);
  const dy = pressed ? 2 : 0;
  const tc = o.disabled ? C.grey : (color === 'yellow' ? C.ink : C.cream);
  const big = o.big ?? (h >= 20);
  const iconW = o.icon ? 16 + (label ? 3 : 0) : 0;
  const lw = label ? tw(label, big) : 0;
  let cx = x + ((w - iconW - lw) >> 1);
  const cy = y + ((h - 2) >> 1) + dy - (o.sub ? 4 : 0);
  if (o.icon) { icon(ctx, o.icon, cx, cy - 8); cx += iconW; }
  if (label) text(ctx, label, cx, cy - (big ? 4 : 3), { big, color: tc, shadow: color === 'yellow' ? null : 'rgba(42,28,30,0.45)' });
  if (o.sub) text(ctx, o.sub, x + (w >> 1), y + h - 10 + dy, { align: 'center', color: color === 'yellow' ? C.ink2 : C.cream });
  if (o.disabled) { ctx.fillStyle = 'rgba(240,228,204,0.5)'; ctx.fillRect(x, y, w, h); }
  if (o.name) ui.named.set(o.name, { x, y, w, h });
  if (onTap) ui.hit(x, y, w, h, (px, py) => { if (o.disabled) { o.onDisabled?.(); play('fel'); return; } onTap(px, py); }, { sound: o.disabled ? false : (o.sound || 'click') });
}
// rund ikonknapp (HUD)
export function iconButton(ctx, x, y, size, name, onTap, o = {}) {
  const pressed = isDown(x, y, size, size);
  nine(ctx, `btn_${o.color || 'yellow'}${pressed ? '_down' : ''}`, x, y, size, size);
  icon(ctx, name, x + ((size - 16) >> 1), y + ((size - 16) >> 1) + (pressed ? 2 : 0) - 1);
  if (o.dot) { ctx.fillStyle = C.dark; ctx.fillRect(x + size - 7, y - 1, 7, 7); ctx.fillStyle = C.red; ctx.fillRect(x + size - 6, y, 5, 5); }
  if (o.badge != null) { const s = String(o.badge), bw = tw(s) + 5; ctx.fillStyle = C.dark; ctx.fillRect(x + size - bw + 2, y + size - 8, bw, 9); text(ctx, s, x + size - bw + 5, y + size - 6, { color: C.gold }); }
  if (o.active) { ctx.strokeStyle = C.gold; ctx.lineWidth = 1; ctx.strokeRect(x - 0.5, y - 0.5, size + 1, size + 1); }
  // ett ord under knappen (spelvyn), så att ikonerna går att förstå
  const lh = o.label ? 9 : 0;
  if (o.label) {
    const lb = fit(o.label, o.labelMax || size + 6), lw = tw(lb);
    // vänsterkolumnens långa ord växer åt vänster, så att de inte går ihop med grannen till höger
    const right = o.labelAlign === 'right' && lw > size + 1;
    const lx = right ? x + size - lw : x + (size >> 1) - (lw >> 1);
    // mörk platta bakom ordet, så att det går att läsa på snö, sand och i kvällsljuset (rapport 2, r2u1)
    ctx.fillStyle = 'rgba(42,28,30,0.78)'; ctx.fillRect(lx - 2, y + size, lw + 4, 9);
    if (right) text(ctx, lb, x + size, y + size + 1, { align: 'right', color: C.cream, shadow: C.dark });
    else text(ctx, lb, x + (size >> 1), y + size + 1, { align: 'center', color: C.cream, shadow: C.dark });
  }
  if (o.name) ui.named.set(o.name, { x, y, w: size, h: size + lh });
  if (onTap) ui.hit(x, y, size, size + lh, onTap, { sound: o.sound });
}
// panel med rubrik på ett träband → inre rektangel
export function panel(ctx, x, y, w, h, title, onClose) {
  nine(ctx, 'panel', x, y, w, h);
  ui.block(x, y, w, h);
  let top = y + 7;
  if (title) {
    const tw0 = Math.min(w - 44, tw(title, true) + 24);
    nine(ctx, 'band', x + ((w - tw0) >> 1), y - 7, tw0, 19);
    text(ctx, title, x + (w >> 1), y - 1, { big: true, align: 'center', color: C.cream, shadow: 'rgba(42,28,30,0.5)' });
    top = y + 16;
  }
  if (onClose) iconButton(ctx, x + w - 17, y - 7, 21, 'close', onClose, { color: 'red', name: 'close' });
  return { x: x + 8, y: top, w: w - 16, h: y + h - top - 7 };
}
export function slot(ctx, x, y, w, h) { nine(ctx, 'slot', x, y, w, h); }
export function bar(ctx, x, y, w, v, color = C.green2, h = 5) {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = C.ink2; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = C.paper3; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  const f = Math.round((w - 2) * Math.max(0, Math.min(1, v)));
  if (f > 0) { ctx.fillStyle = color; ctx.fillRect(x + 1, y + 1, f, h - 2); ctx.fillStyle = 'rgba(255,248,236,0.4)'; ctx.fillRect(x + 1, y + 1, f, 1); }
}
export function stars(ctx, x, y, v) {
  for (let i = 0; i < 5; i++) {
    const full = v >= i + 1, half = !full && v >= i + 0.5;
    icon(ctx, full || half ? 'star' : 'star_empty', x + i * 13, y);
    if (half) { ctx.fillStyle = 'rgba(255,244,220,0.6)'; ctx.fillRect(x + i * 13 + 8, y, 8, 16); }
  }
}
export const happyColor = (v) => (v > 0.66 ? C.green2 : v > 0.4 ? C.gold : C.red);
