// Ritar parken i spelpixlar: marken (förritad i en canvas som byggs om när kartan ändras), skräp, och sedan allt
// som står på marken sorterat efter fotens y: staket, föremål, dinosaurier, gäster och personal. Pratbubblor överst.
import { MAP_W, MAP_H, BUILD, SPECIES } from './data.js';
import { T, TS, idx, inMap, Wof, TER_NAME, interior, plotRect, PLOTS_W, PLOTS_H } from './world.js';
import { groundTile, fenceTile, OBJ_META, objCanvas, vinterEntre, jeep as jeepImg, person, randomLook, staffLook, litter as litterImg } from './art/world.js';
import { dinoFrame, DINO_META, ANIMS, eggCanvas, dinoIconGold } from './art/dinos.js';
import { emote as emoteImg } from './art/ui.js';
import { flipX, cached } from './art/kit.js';
import { vinterNu, snoPaMarken } from './vinter.js';
import { eldNu } from './eld.js';

let groundC = null, groundVer = -1, groundVinter = null;
function buildGround(s) {
  const W = Wof(s);
  const c = groundC || Object.assign(document.createElement('canvas'), { width: MAP_W * TS, height: MAP_H * TS });
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const kind = (x, y) => (!inMap(x, y) ? null : !W.owned[idx(x, y)] ? 'locked' : W.fence[idx(x, y)] ? 'grass' : TER_NAME[s.tiles[idx(x, y)]]);
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const k = kind(x, y);
    const same = (dx, dy) => { const o = kind(x + dx, y + dy); return o === null ? true : o === k; };
    const nb = { n: same(0, -1), s: same(0, 1), w: same(-1, 0), e: same(1, 0), nw: same(-1, -1), ne: same(1, -1), sw: same(-1, 1), se: same(1, 1) };
    const im = groundTile(k, x, y, nb);
    if (im) g.drawImage(im, x * TS, y * TS);
  }
  groundVinter = vinterNu();
  if (groundVinter) snoPaMarken(c);
  groundC = c; groundVer = W.ver;
}
export const invalidateGround = () => { groundVer = -1; };

const lookCache = new Map();
const lookOf = (seed) => { let l = lookCache.get(seed); if (!l) { l = randomLook(seed); lookCache.set(seed, l); if (lookCache.size > 600) lookCache.clear(); } return l; };
function flipped(key, c) { return cached('flip:' + key, () => flipX(c)); }

// anim-namnen för dinosauriernas tillstånd
const DINO_ANIM = { walk: 'walk', eat: 'eat', sleep: 'sleep', happy: 'happy', roar: 'roar', sniff: 'eat', idle: 'idle' };
export function dinoSprite(d, t) {
  const anim = DINO_ANIM[d.st] || 'idle';
  const n = ANIMS[anim] || 1;
  const fps = anim === 'walk' ? 8 : anim === 'sleep' ? 1.5 : anim === 'roar' ? 3 : 5;
  const frame = Math.floor((t + d.id * 0.37) * fps) % n;
  const baby = d.grow < 1;
  const c = dinoFrame(d.sp, { baby, anim, frame, mut: d.mut || null });
  const left = d.dir < 0;
  return { c: left ? flipped(`${d.sp}|${baby}|${anim}|${frame}|${d.mut}`, c) : c, meta: DINO_META[d.sp], baby };
}

// nybyggt (rapportens del 18): föremål faller ner och studsar, staketet reser sig stolpe för stolpe
const born = new Map();
export function markBorn(key) { born.set(key, performance.now()); if (born.size > 200) born.delete(born.keys().next().value); }
const ageOf = (key) => { const b = born.get(key); if (b == null) return 9; const a = (performance.now() - b) / 1000; if (a > 3) born.delete(key); return a; };

// cam = { x, y, z } i spelpixlar (övre vänstra hörnet). vw, vh = synlig bredd/höjd i spelpixlar.
export function drawWorld(ctx, s, sim, cam, vw, vh, t, o = {}) {
  const W = Wof(s);
  const vinter = vinterNu();
  if (groundVer !== W.ver || groundVinter !== vinter) buildGround(s);
  ctx.drawImage(groundC, 0, 0);
  // köpbar mark: markera i byggläget
  if (o.landMode) {
    for (const p of o.landMode) { const r = plotRect(p); ctx.fillStyle = 'rgba(246,208,80,0.28)'; ctx.fillRect(r.x * TS, r.y * TS, r.w * TS, r.h * TS); ctx.strokeStyle = '#f6d050'; ctx.lineWidth = 1; ctx.strokeRect(r.x * TS + 0.5, r.y * TS + 0.5, r.w * TS - 1, r.h * TS - 1); }
  }
  const x0 = Math.max(0, Math.floor(cam.x / TS) - 2), y0 = Math.max(0, Math.floor(cam.y / TS) - 2);
  const x1 = Math.min(MAP_W, Math.ceil((cam.x + vw) / TS) + 2), y1 = Math.min(MAP_H, Math.ceil((cam.y + vh) / TS) + 4);
  const vis = (x, y, m = 48) => x > cam.x - m && x < cam.x + vw + m && y > cam.y - m && y < cam.y + vh + m * 2;
  // skräp
  for (const l of s.litter) if (vis(l.x, l.y)) { const im = litterImg(l.k); if (im) ctx.drawImage(im, l.x - 3, l.y - 3); }
  const list = [];
  // staket
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const id = W.fence[idx(x, y)]; if (!id) continue;
    const e = W.encById.get(id);
    const f = (dx, dy) => inMap(x + dx, y + dy) && W.fence[idx(x + dx, y + dy)] === id;
    const gate = !!(e.gate && e.gate.x === x && e.gate.y === y);
    const fa = ageOf('e' + id) - ((x - e.x) + (y - e.y)) * 0.025;
    if (fa < 0) continue;
    list.push({ y: (y + 1) * TS - (y === e.y ? 0.5 : 0), draw: () => {
      const im = fenceTile(e.fence, { n: f(0, -1), s: f(0, 1), w: f(-1, 0), e: f(1, 0) }, gate); if (!im) return;
      if (fa >= 0.15) { ctx.drawImage(im, x * TS, y * TS - (im.height - TS)); return; }
      // reser sig ur marken: bara den del som syns ovanför rutans underkant
      const sh = Math.max(1, Math.round(im.height * fa / 0.15));
      ctx.drawImage(im, 0, 0, im.width, sh, x * TS, (y + 1) * TS - sh, im.width, sh);
    } });
  }
  // föremål
  for (const ob of s.objs) {
    const b = BUILD[ob.k], fw = b.fw || 1, fh = b.fh || 1;
    const bx = ob.x * TS, by = (ob.y + fh) * TS;
    if (!vis(bx, by, 80)) continue;
    let frame = 0;
    if (ob.k === 'trough') frame = !ob.amt ? 0 : ob.amt < 6 ? 1 : 2;
    else if (ob.k === 'nest') frame = ob.egg ? 1 : 0;
    else if (ob.k === 'bin') frame = (ob.fill || 0) >= 10 ? 1 : 0;
    else frame = Math.floor(t * 4);
    const oa = ageOf('o' + ob.id);
    // faller 8 bildpunkter på 0,12 s, trycks ihop 1 bildpunkt i 0,08 s, sedan stilla
    const drop = oa < 0.12 ? -Math.round(8 * (1 - oa / 0.12)) : 0, squash = oa >= 0.12 && oa < 0.2 ? 1 : 0;
    list.push({ y: by - 1, draw: () => {
      const im = objCanvas(ob.k, { frame }); if (!im) return;
      if (squash) ctx.drawImage(im, bx + Math.round((fw * TS - im.width) / 2), by - im.height + 1, im.width, im.height - 1);
      else ctx.drawImage(im, bx + Math.round((fw * TS - im.width) / 2), by - im.height + drop);
      if (ob.k === 'gate' && vinter) ctx.drawImage(vinterEntre(), bx - 4, by - im.height - 10 + drop);
      if (ob.k === 'statue_gold' && ob.sp) ctx.drawImage(dinoIconGold(ob.sp), bx + Math.round((fw * TS - 24) / 2), by - im.height + 7 + drop);
      if ((ob.lvl || 1) > 1) for (let i = 0; i < Math.min(2, ob.lvl - 1); i++) {   // kioskens nivå: små guldstjärnor bredvid skylten (två från nivå 3)
        const sx = bx + 25 + i * 5, sy = by - im.height + 3 + drop;
        ctx.fillStyle = '#2a1c1e'; ctx.fillRect(sx - 2, sy - 1, 5, 3); ctx.fillRect(sx - 1, sy - 2, 3, 5);
        ctx.fillStyle = '#f6d050'; ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3); ctx.fillStyle = '#fff8ec'; ctx.fillRect(sx, sy, 1, 1);
      }
      if (ob.k === 'nest' && ob.egg && o.hint) { const e = emoteImg('egg'); if (e) ctx.drawImage(e, bx + 3, by - 26 - Math.round(Math.abs(Math.sin(t * 3)) * 3)); }
      if (ob.k === 'bin' && (ob.fill || 0) >= 10) { const e = emoteImg('trash'); if (e) ctx.drawImage(e, bx + 3, by - 30); }
    } });
  }
  // dinosaurier
  for (const d of s.dinos) {
    if (!d.enc || !vis(d.x, d.y, 70)) continue;
    list.push({ y: d.y, draw: () => {
      const { c, meta, baby } = dinoSprite(d, t);
      if (!c) return;
      let fy = meta ? (baby ? meta.babyFootY : meta.footY) : c.height;
      const sink = SPECIES[d.sp].sea && s.tiles[idx(Math.floor(d.x / TS), Math.floor(d.y / TS))] === T.WATER ? (baby ? meta.babySink : meta.sink) : 0;
      if (sink) {   // havsödla i vattnet (r2s5): bara det som är ovanför ytan, ytan vid fötternas rad
        const h = fy - sink; fy = h;
        ctx.drawImage(c, 0, 0, c.width, h, Math.round(d.x - c.width / 2), Math.round(d.y - h), c.width, h);
        drawYta(ctx, d, c, t, baby);
      } else ctx.drawImage(c, Math.round(d.x - c.width / 2), Math.round(d.y - fy));
      if (d.bub) { const e = emoteImg(d.bub.e); if (e) ctx.drawImage(e, Math.round(d.x - 5 + (d.dir < 0 ? -4 : 4)), Math.round(d.y - fy - 13)); }
      if (d.st === 'roar') drawVral(ctx, d, c, fy, t);
      if (o.selDino === d.id) { ctx.fillStyle = '#f6d050'; ctx.fillRect(Math.round(d.x - 1), Math.round(d.y - fy - 6 - Math.abs(Math.sin(t * 4)) * 2), 3, 3); }
    } });
  }
  // gäster och personal
  for (const g of sim?.guests || []) {
    if (g.st === 'hide' || !vis(g.x, g.y)) continue;
    list.push({ y: g.y, draw: () => drawPerson(ctx, lookOf(g.seed), g, t) });
  }
  for (const w of sim?.walkers || []) if (vis(w.x, w.y)) list.push({ y: w.y, draw: () => drawPerson(ctx, staffLook(w.role), w, t) });
  // safarijeeparna (rapportens del 31)
  for (const j of sim?.jeeps?.values() || []) if (vis(j.x, j.y, 40)) list.push({ y: j.y + 8, draw: () => {
    const kor = j.st === 'kor', im = jeepImg(j.ombord.length, kor ? Math.floor(t * 6) : 0, j.face);
    ctx.drawImage(im, Math.round(j.x - im.width / 2), Math.round(j.y - im.height + 3));
    // safariflaggan på en hög stång, så att jeepen syns över gästerna (rapport 2, r2a3)
    const top = Math.round(j.y - im.height + 3), px = Math.round(j.x + (j.face === 'l' ? 6 : j.face === 'r' ? -6 : -7)), wv = kor ? Math.floor(t * 6) & 1 : 0;
    ctx.fillStyle = '#2a1c1e'; ctx.fillRect(px - 1, top - 10, 3, 13); ctx.fillStyle = '#8a6a4a'; ctx.fillRect(px, top - 9, 1, 12);
    const fl = j.face === 'l' ? 1 : -1, fx = fl > 0 ? px + 1 : px - 1;
    ctx.fillStyle = '#2a1c1e'; for (let r = 0; r < 5; r++) { const w0 = [5, 6, 5, 3, 1][r] + (r === 2 ? wv : 0); ctx.fillRect(fl > 0 ? fx : fx - w0 + 1, top - 11 + r, w0, 1); }
    for (let r = 1; r < 4; r++) { const w0 = [0, 4, 3, 1][r] + (r === 2 ? wv : 0); ctx.fillStyle = r === 1 ? '#f6a040' : '#e8604c'; ctx.fillRect(fl > 0 ? fx : fx - w0 + 1, top - 11 + r, w0, 1); }
    if (j.wow > 0) { const e = emoteImg('exclaim'); if (e) ctx.drawImage(e, Math.round(j.x - 5), Math.round(j.y - 30)); }
  } });
  // vinterlek: snögubbar och snöänglar vid vägen (rapport 2, r2a8)
  for (const v of sim?.snolek || []) if (vis(v.x, v.y, 20)) list.push({ y: v.k === 'angel' ? v.y - 8 : v.y, draw: () => (v.k === 'gubbe' ? drawSnogubbe : drawSnoangel)(ctx, v, t) });
  for (const v of o.extra || []) list.push(v);
  list.sort((a, b) => a.y - b.y);
  for (const it of list) it.draw(ctx);
  if (kvallNu()) drawKvall(ctx, s, cam, vw, vh, vis);
  // på vintern faller snö i stället för regn, tätare när det «regnar»
  if (vinter) drawSno(ctx, 0.3 + 0.7 * (sim?.regn?.styrka || 0), cam, vw, vh, t);
  // Vulkanveckan: glöd som stiger över parken (rapport 2, r2s2)
  else if (eldNu()) drawGlod(ctx, cam, vw, vh, t);
  else if (sim?.regn?.styrka > 0) drawRegn(ctx, sim.regn.styrka, cam, vw, vh, t);
}
// Snöfallet: gräddvita flingor på hela bildpunkter som faller långsamt och vajar i sidled. Var sjunde flinga är ett
// litet kors (närmare kameran). k = 0..1 styr tätheten.
function drawGlod(ctx, cam, vw, vh, t) {
  const x0 = Math.floor(cam.x), y0 = Math.floor(cam.y), W = Math.ceil(vw) + 24, H = Math.ceil(vh) + 24, n = Math.round(W * H / 800);
  ctx.fillStyle = 'rgba(200,80,40,0.07)'; ctx.fillRect(x0 - 4, y0 - 4, W, H);   // varmt sken från vulkanen
  for (let i = 0; i < n; i++) {
    const v = 10 + hsh(i, 1) * 10, rise = (hsh(i, 2) * H + t * v) % H, p = rise / H;
    if (p > 0.8 && (Math.floor(t * 8 + i) & 1)) continue;   // slocknar högt upp
    const x = x0 - 8 + Math.floor((hsh(i, 3) * W + Math.sin(t * (1 + hsh(i, 5)) + i) * 3 + W * 4) % W), y = y0 + H - 12 - Math.floor(rise);
    if (i % 3 === 0 && p < 0.6) {   // stor gnista: gul kärna, orange runt
      ctx.fillStyle = '#e8604c'; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
      ctx.fillStyle = '#f6d050'; ctx.fillRect(x, y, 1, 1);
    } else { ctx.fillStyle = p < 0.4 ? '#f6d050' : p < 0.7 ? '#f6a040' : '#e8604c'; ctx.fillRect(x, y, 1, 1); if (i & 1) ctx.fillRect(x, y + 1, 1, 1); }
  }
}
function drawSno(ctx, k, cam, vw, vh, t) {
  const x0 = Math.floor(cam.x), y0 = Math.floor(cam.y), W = Math.ceil(vw) + 24, H = Math.ceil(vh) + 24;
  if (k > 0.35) { ctx.fillStyle = `rgba(70,84,118,${(0.16 * (k - 0.3)).toFixed(3)})`; ctx.fillRect(x0 - 4, y0 - 4, W, H); }
  const n = Math.round(W * H / 420 * k);
  ctx.fillStyle = '#fff8ec';
  for (let i = 0; i < n; i++) {
    const big = i % 7 === 0, v = (big ? 26 : 14) + hsh(i, 1) * 12, fall = (hsh(i, 2) * H + t * v) % H;
    const sway = Math.round(Math.sin(t * (0.8 + hsh(i, 5)) + i) * (big ? 3 : 2));
    const x = x0 - 8 + Math.floor((hsh(i, 3) * W + sway + W * 4) % W), y = y0 - 12 + Math.floor(fall);
    if (big) { ctx.fillRect(x, y, 1, 1); ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1); }
    else ctx.fillRect(x, y, 1, 1);
  }
}
// Kvällsljuset 18–06 (rapportens del 19), samma klocka som kvällsljudet i sound.js (?kvall=1/0 i adressen för prov):
// en varm, mörkare ton över parken, lyktorna lyser och kioskerna kastar ljus framför sig. Platta ytor, inga gradienter.
export const kvallNu = () => { const q = /[?&]kvall=([01])/.exec(location.search); if (q) return q[1] === '1'; const h = new Date().getHours(); return h >= 18 || h < 6; };
function pixEll(ctx, cx, cy, rx, ry) { for (let dy = -ry; dy <= ry; dy++) { const h = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) ** 2)); ctx.fillRect(Math.round(cx - h), Math.round(cy + dy), h * 2, 1); } }
// Snögubben byggs nerifrån (tre klot), står kvar och smälter de sista 10 sekunderna. Varm snö: gräddvit med
// lila-grå skuggor, ljuset uppifrån vänster, kontur i en mörkare ton (sel-out), ingen svart.
const SNO = ['#fff8ec', '#e4dcea', '#c2b8d0', '#8e82a4'];
function klot(ctx, cx, cy, r) {
  for (let dy = -r - 1; dy <= r + 1; dy++) { const hw = Math.floor(Math.sqrt(Math.max(0, (r + 1) * (r + 1) - dy * dy))); ctx.fillStyle = SNO[3]; ctx.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1); }
  for (let dy = -r; dy <= r; dy++) {
    const hw = Math.floor(Math.sqrt(r * r - dy * dy));
    ctx.fillStyle = SNO[1]; ctx.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1);
    // ljuset uppifrån vänster: övre vänstra delen ljusast, nedersta raden i skugga
    if (dy < 0) { ctx.fillStyle = SNO[0]; ctx.fillRect(cx - hw, cy + dy, dy < -r / 2 ? hw * 2 + 1 : hw + 1, 1); }
    if (dy >= r - 1) { ctx.fillStyle = SNO[2]; ctx.fillRect(cx - hw + 1, cy + dy, Math.max(1, hw * 2 - 1), 1); }
  }
}
function drawSnogubbe(ctx, v, t) {
  const x = Math.round(v.x), y = Math.round(v.y), p = Math.min(1, v.t / 3), smalt = Math.max(0, (v.t - (v.life - 10)) / 10);
  if (smalt >= 1) return;
  ctx.fillStyle = 'rgba(90,70,110,0.22)'; ctx.fillRect(x - 6, y + 1, 13, 2); ctx.fillRect(x - 4, y + 3, 9, 1);
  const steg = smalt > 0 ? 3 - Math.floor(smalt * 3) : p < 0.4 ? 1 : p < 0.75 ? 2 : 3;
  klot(ctx, x, y - 4, smalt > 0.66 ? 3 : 4);
  if (steg >= 2) klot(ctx, x, y - 11, 3);
  if (steg >= 3) {
    klot(ctx, x, y - 16, 2);
    if (p >= 1 && smalt < 0.34) {
      ctx.fillStyle = '#2a1c1e'; ctx.fillRect(x - 1, y - 17, 1, 1); ctx.fillRect(x + 1, y - 17, 1, 1); ctx.fillRect(x, y - 12, 1, 1); ctx.fillRect(x, y - 10, 1, 1);
      ctx.fillStyle = '#e8803c'; ctx.fillRect(x + 1, y - 16, 2, 1);
      ctx.fillStyle = '#c23e3a'; ctx.fillRect(x - 2, y - 14, 5, 1); ctx.fillRect(x + 2, y - 13, 1, 2);
      ctx.fillStyle = '#6a4a2e'; ctx.fillRect(x - 6, y - 12, 3, 1); ctx.fillRect(x - 7, y - 13, 1, 1); ctx.fillRect(x + 4, y - 12, 3, 1); ctx.fillRect(x + 7, y - 13, 1, 1);
    }
  }
}
// Snöängeln: ett avtryck i snön där vingarna sveper ut under de första två sekunderna, sedan tonar det bort.
function drawSnoangel(ctx, v) {
  const x = Math.round(v.x), y = Math.round(v.y) - 6, p = Math.min(1, v.t / 2), a = v.t > v.life - 10 ? (v.life - v.t) / 10 : 1;
  ctx.globalAlpha = Math.max(0, a);
  const w = 2 + Math.round(p * 3);
  ctx.fillStyle = SNO[2];
  ctx.fillRect(x - 1, y - 4, 3, 3);                       // huvudet
  ctx.fillRect(x - 2, y - 1, 5, 4);                       // kroppen
  ctx.fillRect(x - 2 - w, y - 2 + (p < 1 ? 1 : 0), w, 2); ctx.fillRect(x + 3, y - 2 + (p < 1 ? 1 : 0), w, 2);   // vingarna
  ctx.fillRect(x - 3, y + 3, 2, 3); ctx.fillRect(x + 2, y + 3, 2, 3);                                            // benen, isär
  ctx.fillStyle = SNO[1]; ctx.fillRect(x, y - 3, 1, 1); ctx.fillRect(x - 1, y, 3, 2);
  ctx.globalAlpha = 1;
}
function drawKvall(ctx, s, cam, vw, vh, vis) {
  // i snön blir kvällen blåare och ljuset varmare och starkare, annars syns ljuspölarna inte mot den ljusa marken
  // (rapport 2, r2a5)
  const sno = vinterNu();
  ctx.fillStyle = sno ? 'rgba(40,32,78,0.42)' : 'rgba(46,28,62,0.34)';
  ctx.fillRect(Math.floor(cam.x) - 4, Math.floor(cam.y) - 4, Math.ceil(vw) + 24, Math.ceil(vh) + 24);
  for (const ob of s.objs) {
    const b = BUILD[ob.k], fw = b.fw || 1, fh = b.fh || 1, bx = ob.x * TS, by = (ob.y + fh) * TS;
    if (!vis(bx, by, 60)) continue;
    if (ob.k === 'lamp') {
      ctx.fillStyle = sno ? 'rgba(255,170,70,0.26)' : 'rgba(255,206,110,0.16)'; pixEll(ctx, bx + 8, by - 1, sno ? 18 : 15, sno ? 7 : 6); pixEll(ctx, bx + 8, by - 1, sno ? 11 : 9, sno ? 5 : 4);
      if (sno) { ctx.fillStyle = 'rgba(255,190,90,0.3)'; pixEll(ctx, bx + 8, by - 1, 5, 2); }
      ctx.fillStyle = sno ? 'rgba(255,190,90,0.38)' : 'rgba(255,214,120,0.28)'; ctx.fillRect(bx + 3, by - 27, 10, 9);
      ctx.fillStyle = '#fff0b0'; ctx.fillRect(bx + 5, by - 25, 6, 5); ctx.fillStyle = '#fffbe0'; ctx.fillRect(bx + 6, by - 24, 2, 2);
    } else if (b.cat === 'shop' || ob.k === 'toilet' || ob.k === 'hatchery' || ob.k === 'lab') {
      ctx.fillStyle = sno ? 'rgba(255,165,70,0.26)' : 'rgba(255,200,110,0.13)'; pixEll(ctx, bx + fw * TS / 2, by + 3, fw * 8 + (sno ? 7 : 4), sno ? 6 : 5);
      if (sno) { ctx.fillStyle = 'rgba(255,200,110,0.22)'; ctx.fillRect(bx + 2, by - TS + 4, fw * TS - 4, 6); }
    }
  }
}
// Regnskuren: himlen mörknar lite (varmt lila, inte svart) och regnet faller snett från höger, 1 bildpunkt brett,
// med små stänk på marken. Allt på hela bildpunkter, inga gradienter. k = 0..1 tonas in och ut på 3 s (sim.js).
const hsh = (i, s) => { let n = Math.imul(i + 1, 374761393) + Math.imul(s, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
function drawRegn(ctx, k, cam, vw, vh, t) {
  const x0 = Math.floor(cam.x), y0 = Math.floor(cam.y), W = Math.ceil(vw) + 24, H = Math.ceil(vh) + 24;
  ctx.fillStyle = `rgba(58,44,78,${(0.2 * k).toFixed(3)})`;
  ctx.fillRect(x0 - 4, y0 - 4, W, H);
  const n = Math.round(W * H / 230 * k);
  ctx.fillStyle = `rgba(206,228,255,${(0.6 * k).toFixed(3)})`;
  for (let i = 0; i < n; i++) {
    const v = 150 + hsh(i, 1) * 70, fall = (hsh(i, 2) * H + t * v) % H;
    const x = x0 - 8 + Math.floor((hsh(i, 3) * W - fall * 0.3 + W * 4) % W), y = y0 - 12 + Math.floor(fall);
    ctx.fillRect(x, y, 1, 3); ctx.fillRect(x - 1, y + 3, 1, 2);
  }
  ctx.fillStyle = `rgba(232,244,255,${(0.7 * k).toFixed(3)})`;
  const m = Math.round(W * H / 900 * k);
  for (let i = 0; i < m; i++) {
    const f = t * 3 + hsh(i, 4), c = Math.floor(f), p = f - c;
    const x = x0 + Math.floor(hsh(i, c * 7 + 5) * W), y = y0 + Math.floor(hsh(i, c * 7 + 6) * H);
    if (p < 0.35) ctx.fillRect(x, y, 1, 1);
    else if (p < 0.7) { ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); }
  }
}
// ljudbågar framför gapet när en stor dinosaurie vrålar (rapport 2, r2a9)
// vattenytan runt en simmande havsödla: en ljus linje där kroppen bryter ytan, krusningar som glider utåt och plask
// när den hoppar (happy) under vattenshowen. Allt i hela bildpunkter, vattnets egna toner.
function drawYta(ctx, d, c, t, baby) {
  const sz = SPECIES[d.sp].size * (baby ? 0.55 : 1), hw = Math.round(4 + sz * 3.2), x = Math.round(d.x), y = Math.round(d.y);
  const ph = (t * 2 + d.id * 0.37) % 1, ut = Math.round(ph * 4);
  ctx.fillStyle = '#a8e4f0'; ctx.fillRect(x - hw, y, hw * 2, 1);
  ctx.fillStyle = '#fff8ec';
  ctx.fillRect(x - hw - 2 - ut, y, 2, 1); ctx.fillRect(x + hw + ut, y, 2, 1);
  if (d.st === 'walk') { const bx = d.dir < 0 ? x + hw : x - hw - 3; ctx.fillRect(bx - ut * (d.dir < 0 ? -1 : 1), y + 1, 3, 1); }
  if (d.st === 'happy') {   // plask: droppar i en båge från ytan
    const f = Math.floor((t + d.id * 0.37) * 5) % 4, sp = [[-1, 0], [-2, -2], [-3, -3], [-4, -1]][f];
    ctx.fillStyle = '#fff8ec';
    for (const s of [-1, 1]) { ctx.fillRect(x + s * (hw + 1 - sp[0]), y + sp[1] - 1, 1, 1); ctx.fillRect(x + s * (hw - 2 - sp[0] * 1.5 | 0), y + sp[1] * 2 - 1, 1, 1); }
    ctx.fillStyle = '#6cc4e4'; ctx.fillRect(x - hw + 1, y - 1, 2, 1); ctx.fillRect(x + hw - 3, y - 1, 2, 1);
  }
}

function drawVral(ctx, d, c, fy, t) {
  const f = d.dir < 0 ? -1 : 1, hx = Math.round(d.x + f * (c.width / 2 - 1)), hy = Math.round(d.y - fy + Math.min(8, c.height * 0.3)), k = Math.floor(t * 6) % 3;
  for (let i = 0; i < 3; i++) {
    const st = (i + k) % 3, r = 4 + st * 3;
    for (const [col, oy] of [['#8a5a3a', 1], ['#fff8ec', 0]]) {
      ctx.fillStyle = col; ctx.globalAlpha = 1 - st * 0.25;
      for (let j = -r; j <= r; j++) { if (Math.abs(j) > r * 0.7) continue; const w = Math.round(Math.sqrt(r * r - j * j)); ctx.fillRect(hx + f * (1 + w), hy + j + oy, 1, 1); }
    }
  }
  ctx.globalAlpha = 1;
}
// VIP-gästens höga hatt (rapport 2, r2s4): mörklila med rött band, kontur i en mörkare ton, och en guldstjärna som blinkar
function drawHatt(ctx, x, top, t, g) {
  const y = top + 1;
  ctx.fillStyle = '#2a1c1e'; ctx.fillRect(x - 5, y + 1, 11, 2); ctx.fillRect(x - 3, y - 6, 7, 8);
  ctx.fillStyle = '#52307c'; ctx.fillRect(x - 4, y + 1, 9, 1); ctx.fillRect(x - 2, y - 5, 5, 6);
  ctx.fillStyle = '#7a4ca8'; ctx.fillRect(x - 2, y - 5, 1, 6);
  ctx.fillStyle = '#c8503e'; ctx.fillRect(x - 2, y - 1, 5, 1);
  if ((Math.floor(t * 2 + (g.id || 0)) & 3) === 0) { ctx.fillStyle = '#f6d050'; ctx.fillRect(x + 4, y - 8, 1, 3); ctx.fillRect(x + 3, y - 7, 3, 1); }
}
function drawPerson(ctx, look, g, t) {
  const anim = g.st === 'walk' ? 'walk' : g.st === 'sit' ? 'sit' : g.st === 'eat' ? 'eat' : g.st === 'watch' && g.bub ? 'cheer' : 'idle';
  let dir = g.dir ?? 0;
  if (g.st === 'watch' && g.face) { const dx = g.face[0] - g.x, dy = g.face[1] - g.y; dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : (dy > 0 ? 0 : 1); }
  const frame = Math.floor((t + (g.id || 0) * 0.21) * (anim === 'walk' ? 8 : 3)) % 4;
  const im = person(look, dir, anim, frame);
  if (!im) return;
  const hy = g.hopp > 0 ? Math.round(Math.sin(Math.PI * (1 - g.hopp / 0.5)) * 4) : 0;   // hoppar till av vrålet (r2a9)
  ctx.drawImage(im, Math.round(g.x - 9), Math.round(g.y - 24 - hy));
  if (g.wet > 0.25) {   // blöt gäst: droppar faller från kläderna
    ctx.fillStyle = 'rgba(168,228,240,' + Math.min(1, g.wet).toFixed(2) + ')';
    for (const [dx, o] of [[-4, 0], [3, 0.5]]) { const p = (t * 1.6 + (g.id || 0) * 0.37 + o) % 1; ctx.fillRect(Math.round(g.x + dx), Math.round(g.y - 14 + p * 13), 1, p < 0.85 ? 2 : 1); }
  }
  if (g.vip) drawHatt(ctx, Math.round(g.x), Math.round(g.y - 24 - hy), t, g);
  if (g.bub) { const e = emoteImg(g.bub.e); if (e) ctx.drawImage(e, Math.round(g.x - 5), Math.round(g.y - im.height - 12 - (g.vip ? 6 : 0))); }
  if (g.tag) g.tag(ctx, g.x, g.y - im.height - 2);
}
