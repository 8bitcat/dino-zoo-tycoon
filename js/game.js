// Spelskärmen: kameran över parken, HUD:en, byggläget och tryck på kartan. Rutorna (paneler) ligger i menus.js.
import { digOpen, digReady, SITES } from './utgravning.js';
import { ui, C, text, tw, fit, wrap, button, iconButton, icon, nine, bar, stars, panel, slot } from './gui.js';
import { L, num, lower } from './i18n.js';
import { BUILD, BUILD_TABS, FENCES, TERRAIN, GOALS, SPECIES, xpFor, MAX_LEVEL, MAP_W, MAP_H } from './data.js';
import { vinterNu } from './vinter.js';
import { TS, idx, inMap, Wof, canPlace, canEnclose, previewGate, encCost, encAt, objAt, buyablePlots, nextLandCost, plotOf, plotRect, interior, plotBuyable } from './world.js';
import { drawWorld, markBorn } from './render.js';
import { questDot } from './uppdrag.js';
import { objCanvas } from './art/world.js';
import { dinoIconGold } from './art/dinos.js';
import { play } from './sound.js';

export function makeGame(G, opts = {}) {
  // opts.visit: besök i en väns park (samspel.js). Då är s/sim parkens kopia och visit sköter uppdateringen.
  const visit = opts.visit || null;
  const s = visit ? visit.s : G.s, sim = visit ? visit.sim : G.sim;
  const g0 = s.objs.find((o) => o.k === 'gate');
  const cam = { x: (g0 ? (g0.x + 1.5) * TS : 400) - (ui.W >> 1), y: (g0 ? (g0.y + 2) * TS : 300) - ui.H, z: 1 };
  let mode = 'play', tab = 'path', tool = null, fence = 1;
  let drag = null, ghost = null, pops = [], toasts = [], selDino = null, buildTop = 0;
  const game = { name: visit ? 'visit' : 'game', visit, cam, get mode() { return mode; }, get tool() { return tool; } };

  // ---------- kameran ----------
  const view = () => ({ vw: ui.W / cam.z, vh: ui.H / cam.z });
  function clampCam() {
    const { vw, vh } = view();
    cam.x = Math.max(0, Math.min(MAP_W * TS - vw, cam.x));
    cam.y = Math.max(-24, Math.min(MAP_H * TS - vh + 30, cam.y));
  }
  const toWorld = (ux, uy) => [cam.x + ux / cam.z, cam.y + uy / cam.z];
  const toTile = (ux, uy) => { const [wx, wy] = toWorld(ux, uy); return [Math.floor(wx / TS), Math.floor(wy / TS)]; };
  game.center = (wx, wy, z) => { if (z) cam.z = z; const { vw, vh } = view(); cam.x = wx - vw / 2; cam.y = wy - vh / 2; clampCam(); };
  game.zoom = (dz, ux = ui.W / 2, uy = ui.H / 2) => {
    const nz = 1; // en bildpunkt är lika stor överallt (Drömgården-stilen): ingen zoom if (nz === cam.z) return;
    const [wx, wy] = toWorld(ux, uy); cam.z = nz; cam.x = wx - ux / nz; cam.y = wy - uy / nz; clampCam();
  };
  game.pan = (dx, dy) => { cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); };
  game.pinch = (d) => game.zoom(d > 0 ? 1 : -1);
  game.wheel = (dy) => game.zoom(dy < 0 ? 1 : -1);

  // ---------- meddelanden ----------
  game.toast = (m, life = 2.6, o = {}) => { const str = Array.isArray(m) ? L(m) : String(m); toasts = toasts.filter((x) => x.s !== str); toasts.push({ s: str, life, ...o }); if (toasts.length > 3) toasts.shift(); };
  // målraden blinkar när ett mål är nått, och lappen pekar på den (rapport 2, r2m2)
  let goalFlash = 0, goalMsg = null;
  game.goalReached = (m) => { goalFlash = -1; goalMsg = m; if (mode === 'build') { if (!later.includes(m)) later.push(m); } else game.toast(m, 4, { pil: 'goal' }); };
  game.pop = (p) => pops.push({ ...p, life: 1.4 });
  // byggpuffen (rapportens del 18): dammoln vid foten och kostnaden som flyger upp
  let puffs = [];
  function puff(tx, ty, w, h, cost, big) {
    puffs.push({ x: tx * TS, y: (ty + h) * TS, w: w * TS, t: 0, big });
    if (cost > 0) game.pop({ x: (tx + w / 2) * TS, y: ty * TS, t: '-' + num(cost), col: '#ffd0c0' });
  }
  function built(o, x, y, w, h, cost) { if (o) markBorn('o' + o.id); puff(x, y, w, h, cost); }
  function drawPuffs(c, dt) {
    for (const p of puffs) {
      p.t += dt; const f = Math.min(2, Math.floor(p.t / 0.11));   // tre bilder
      const n = p.big ? Math.max(4, Math.round(p.w / 12)) : 3;
      for (let i = 0; i < n; i++) {
        const cx = p.x + (p.w * (i + 0.5)) / n, sp = (i - (n - 1) / 2) * (1 + f);
        const r = [2, 3, 2][f], x = Math.round(cx + sp), y = Math.round(p.y - 2 - f * 2 - (i % 2));
        c.fillStyle = f === 2 ? '#d8c09a' : '#f2e2c4'; c.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2); c.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2);
        if (f < 2) { c.fillStyle = '#fff8ec'; c.fillRect(x - r + 1, y - r + 1, 2, 1); }
      }
    }
    puffs = puffs.filter((p) => p.t < 0.33);
  }

  // ---------- bygga ----------
  // lappar som väntar tills byggläget stängs (t.ex. «Målet nått», som annars täcker verktygen)
  let later = [];
  game.afterBuild = (m) => { if (mode === 'build') { if (!later.includes(m)) later.push(m); } else game.toast(m); };
  game.setMode = (m) => { mode = m; tool = null; ghost = null; drag = null; sugg = null; if (m === 'build') G.guideEvent?.('build_open'); else { later.forEach((x) => game.toast(x, 4, x === goalMsg ? { pil: 'goal' } : {})); later = []; } };
  game.setTool = (k) => { tool = tool === k ? null : k; ghost = null; G.guideEvent?.('tool:' + k); };
  game.setTab = (t) => { tab = t; tool = null; };
  function toolCost(k) { return k === 'enclosure' ? null : k?.startsWith('ter_') ? 5 : BUILD[k]?.cost; }
  function tryAt(tx, ty, commit) {
    if (!tool) return null;
    if (tool === 'path') {
      const c = canPlace(s, 'path', tx, ty);
      if (commit && c.ok) { sim.act('path', tx, ty); play('tap'); G.guideEvent?.('built:path'); }
      return { ok: c.ok, x: tx, y: ty, w: 1, h: 1, why: c.why };
    }
    if (tool === 'bulldoze') {
      const ok = !!(objAt(s, tx, ty) || Wof(s).fence[idx(tx, ty)] || s.tiles[idx(tx, ty)] === 1);
      if (commit && ok) sim.act('bulldoze', tx, ty);
      return { ok, x: tx, y: ty, w: 1, h: 1 };
    }
    if (tool.startsWith('ter_')) {
      const e = encAt(s, tx, ty), i = e && interior(e);
      const ok = !!(e && tx >= i.x && ty >= i.y && tx < i.x + i.w && ty < i.y + i.h);
      if (commit && ok) { const r = sim.act('terrain', e.id, tx, ty, tool.slice(4)); if (r.ok && !r.same) play('tap'); }
      return { ok, x: tx, y: ty, w: 1, h: 1, why: ok ? null : ['Paint inside an enclosure', 'Måla i en inhägnad'] };
    }
    const b = BUILD[tool]; if (!b) return null;
    const x = tx - ((b.fw || 1) >> 1) + ((b.fw || 1) > 1 ? 1 : 0) - ((b.fw || 1) > 1 ? 1 : 0), y = ty - (b.fh || 1) + 1;
    const c = canPlace(s, tool, x, y, null, (s.gratis?.[tool] || 0) > 0);
    if (commit) {
      const r = sim.act('build', tool, x, y);
      if (r.ok) { built(r.o, x, y, b.fw || 1, b.fh || 1, r.fri ? 0 : b.cost); G.guideEvent?.('built:' + tool); if (b.cat === 'shop' || b.cat === 'core' || tool === 'trough') { tool = null; ghost = null; } }
    }
    return { ok: c.ok, x, y, w: b.fw || 1, h: b.fh || 1, why: c.why, k: tool };
  }

  // ---------- tryck på kartan ----------
  game.pointerDown = (ux, uy) => {
    drag = { sx: ux, sy: uy, lx: ux, ly: uy, moved: false, t0: performance.now() };
    if (mode === 'build' && tool) {
      const [tx, ty] = toTile(ux, uy);
      drag.tile = [tx, ty];
      if (tool === 'enclosure') drag.rect = [tx, ty];
      else if (tool === 'path' || tool === 'bulldoze' || tool.startsWith('ter_')) { drag.paint = true; drag.last = null; }
      else ghost = tryAt(tx, ty, false);
    }
  };
  game.pointerMove = (ux, uy) => {
    if (!drag) return;
    if (Math.abs(ux - drag.sx) + Math.abs(uy - drag.sy) > 4) drag.moved = true;
    const [tx, ty] = toTile(ux, uy);
    if (mode === 'build' && tool) {
      if (drag.paint) { const k = tx + ',' + ty; if (k !== drag.last) { drag.last = k; paintLine(drag.tile, [tx, ty]); drag.tile = [tx, ty]; } return; }
      if (drag.rect) { drag.cur = [tx, ty]; return; }
      if (tool !== 'land') { ghost = tryAt(tx, ty, false); return; }
    }
    if (drag.moved) { game.pan(ux - drag.lx, uy - drag.ly); }
    drag.lx = ux; drag.ly = uy;
  };
  function paintLine([ax, ay], [bx, by]) {
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let i = n ? 1 : 0; i <= n; i++) {
      const x = Math.round(ax + (bx - ax) * i / (n || 1)), y = Math.round(ay + (by - ay) * i / (n || 1));
      // vägar går bara rakt: gå först i x, sedan i y
      tryAt(x, y, true);
    }
  }
  game.pointerUp = (ux, uy) => {
    const d = drag; drag = null;
    if (!d) return;
    const [tx, ty] = toTile(ux, uy);
    if (mode === 'build' && tool) {
      if (d.paint) { if (!d.moved) tryAt(tx, ty, true); return; }
      if (d.rect) {
        const [ax, ay] = d.rect, bx = d.cur ? d.cur[0] : tx, by = d.cur ? d.cur[1] : ty;
        let x = Math.min(ax, bx), y = Math.min(ay, by), w = Math.abs(bx - ax) + 1, h = Math.abs(by - ay) + 1;
        if (!d.moved) { if (sugg && tx >= sugg.x && ty >= sugg.y && tx < sugg.x + sugg.w && ty < sugg.y + sugg.h) ({ x, y, w, h } = sugg); else { x = tx - 2; y = ty - 2; w = 6; h = 6; } }
        const r = sim.act('enclose', x, y, w, h, fence);
        if (r.ok) { if (s.encs.length === 1) G.st8?.('inhagnad'); markBorn('e' + r.e.id); puff(x, y + h - 1, w, 1, encCost(w, h, fence), true); G.guideEvent?.('built:enclosure'); tool = null; sugg = null; if (!r.e.gate) game.toast(['Lay a path up to the fence – that is where the gate goes.', 'Lägg en väg fram till staketet – där hamnar grinden.'], 5); }
        return;
      }
      if (tool === 'land') {
        const p = plotOf(tx, ty);
        if (inMap(tx, ty) && buyablePlots(s).includes(p) && plotBuyable(p)) G.menus.show('confirm', { title: ['Buy land', 'Köp mark'], text: L(['Buy this land for {0} coins?', 'Köpa marken för {0} mynt?'], num(nextLandCost(s))), ok: () => sim.act('land', p) });
        return;
      }
      ghost = tryAt(tx, ty, false);
      if (ghost) { if (!ghost.ok) { if (ghost.why) game.toast(ghost.why); play('fel'); } else tryAt(tx, ty, true); }
      return;
    }
    if (d.moved) return;
    tapWorld(ux, uy, tx, ty);
  };
  function tapWorld(ux, uy, tx, ty) {
    const [wx, wy] = toWorld(ux, uy);
    if (visit) { visit.tap(wx, wy, tx, ty); return; }
    // en dinosaurie nära trycket
    // en rymd dinosaurie fångas med ett tryck (lite större träffyta)
    const lo = s.dinos.find((d) => d.loose && Math.abs(d.x - wx) < 22 && wy > d.y - 34 && wy < d.y + 10);
    if (lo && !visit) { sim.act('catchDino', lo.id); return; }
    const dn = s.dinos.filter((d) => d.enc && Math.abs(d.x - wx) < 14 + SPECIES[d.sp].size * 3 && wy > d.y - 10 - SPECIES[d.sp].size * 7 && wy < d.y + 6)
      .sort((a, b) => Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy))[0];
    const o = inMap(tx, ty) ? objAt(s, tx, ty) : null;
    if (o?.k === 'nest' && o.egg) { sim.act('collectNest', o.id); G.toast(['Egg collected! Hatch it in the hatchery.', 'Ägget plockat! Kläck det i kläckeriet.']); G.guideEvent?.('nest'); return; }
    if (dn) { selDino = dn.id; G.menus.show('dino', dn.id); return; }
    if (o) {
      if (o.k === 'hatchery') { G.menus.show('hatchery'); return; }
      if (o.k === 'lab') { G.menus.show('research'); return; }
      if (o.k === 'gate') { G.menus.show('park'); return; }
      if (o.k === 'staff_hut') { G.menus.show('staff'); return; }
      if (o.enc) { G.menus.show('enc', o.enc); return; }
      G.menus.show('obj', o.id); return;
    }
    const e = inMap(tx, ty) ? encAt(s, tx, ty) : null;
    if (e) { G.menus.show('enc', e.id); return; }
    // en gäst
    const g = sim.guests.find((q) => Math.abs(q.x - wx) < 7 && wy > q.y - 22 && wy < q.y + 3);
    if (g) { G.menus.show('guest', g.id); return; }
    if (inMap(tx, ty) && !Wof(s).owned[idx(tx, ty)]) { game.setMode('build'); tool = 'land'; tab = 'land'; }
  }

  // ---------- rita ----------
  game.draw = (ctx, dt, layers) => {
    if (visit) visit.update(dt); else if (!G.menus.open || G.menus.lets?.()) sim.update(dt);
    ui.t += dt;
    const t = ui.t;
    clampCam();
    const { vw, vh } = view();
    const landMode = mode === 'build' && tool === 'land' ? buyablePlots(s).filter(plotBuyable) : null;
    layers.world(cam, (c) => {
      drawWorld(c, s, sim, cam, vw, vh, t, { landMode, selDino: G.menus.is('dino') ? selDino : null, hint: true, extra: (visit ? visit.sprites : G.extraSprites)?.(c, t) });
      drawGhost(c);
      drawPuffs(c, dt);
      if (!visit) drawHungry(c, t);
      // röd ring som blinkar under en rymd dinosaurie
      for (const d of s.dinos) if (d.loose && Math.floor(t * 4) % 2 === 0) { c.strokeStyle = '#e8604c'; c.lineWidth = 1; c.strokeRect(Math.round(d.x) - 12.5, Math.round(d.y) - 2.5, 25, 6); }
      for (const p of pops) {
        const y = p.y - (1.4 - p.life) * 14;
        if (p.c === 'coin') { icon(c, 'coin', p.x - 14, y - 6); text(c, p.t, p.x + 3, y - 3, { color: '#fff0a0', shadow: '#2a1c1e' }); }
        else text(c, p.t, p.x, y, { align: 'center', color: p.col || '#fff8ec', shadow: '#2a1c1e' });
      }
    });
    pops = pops.filter((p) => (p.life -= dt) > 0);
    layers.ui((c) => drawHud(c, dt));
  };
  function drawGhost(c) {
    if (mode !== 'build' || !tool) return;
    if (drag?.rect) {
      const [ax, ay] = drag.rect, [bx, by] = drag.cur || drag.rect;
      const x = Math.min(ax, bx), y = Math.min(ay, by), w = Math.abs(bx - ax) + 1, h = Math.abs(by - ay) + 1;
      const r = canEnclose(s, x, y, w, h, fence);
      c.fillStyle = r.ok ? 'rgba(134,192,74,0.35)' : 'rgba(194,62,58,0.35)'; c.fillRect(x * TS, y * TS, w * TS, h * TS);
      c.strokeStyle = r.ok ? '#a8d65a' : '#e8604c'; c.lineWidth = 2; c.strokeRect(x * TS + 1, y * TS + 1, w * TS - 2, h * TS - 2);
      text(c, `${w}×${h}  ${num(encCost(w, h, fence))}`, x * TS + 4, y * TS + 4, { color: '#fff8ec', shadow: '#2a1c1e' });
      if (!r.ok && r.why) text(c, L(r.why), x * TS + 4, y * TS + 14, { color: '#ffd0c0', shadow: '#2a1c1e' });
      // var grinden hamnar (mot vägen) – eller att den saknar väg
      if (w >= 3 && h >= 3) {
        const gt = previewGate(s, x, y, w, h);
        if (gt) drawGateMark(c, gt, t0());
        else if (r.ok) text(c, L(['No path next to it – no gate yet', 'Ingen väg intill – ingen grind än']), x * TS + 4, y * TS + 14, { color: '#ffd0c0', shadow: '#2a1c1e' });
      }
      return;
    }
    if (tool === 'enclosure') { drawSugg(c); return; }
    if (!ghost) return;
    c.globalAlpha = 0.7;
    if (ghost.k && BUILD[ghost.k]?.cat !== 'path') { const im = objCanvas(ghost.k, { frame: 0 }); if (im) c.drawImage(im, ghost.x * TS + Math.round((ghost.w * TS - im.width) / 2), (ghost.y + ghost.h) * TS - im.height); if (im && ghost.k === 'statue_gold' && s.statyer?.[0]) c.drawImage(dinoIconGold(s.statyer[0]), ghost.x * TS + Math.round((ghost.w * TS - 24) / 2), (ghost.y + ghost.h) * TS - im.height + 7); }
    c.globalAlpha = 1;
    c.fillStyle = ghost.ok ? 'rgba(134,192,74,0.4)' : 'rgba(194,62,58,0.45)';
    c.fillRect(ghost.x * TS, ghost.y * TS, ghost.w * TS, ghost.h * TS);
  }

  const t0 = () => ui.t;
  // grindmärket: en guldram på rutan och en liten pil från vägen
  function drawGateMark(c, gt, t) {
    const on = Math.floor(t * 3) % 2 === 0;
    c.fillStyle = 'rgba(255,224,120,0.75)'; c.fillRect(gt.x * TS, gt.y * TS, TS, TS);
    c.strokeStyle = on ? '#ffe078' : '#fff8ec'; c.lineWidth = 1; c.strokeRect(gt.x * TS + 0.5, gt.y * TS + 0.5, TS - 1, TS - 1);
    const lx = gt.x * TS + 8 + (gt.ox - gt.x) * 14, ly = gt.y * TS + 8 + (gt.oy - gt.y) * 14 - 4;
    text(c, L(['Gate', 'Grind']), lx, ly, { align: 'center', color: '#ffe078', shadow: '#2a1c1e' });
  }
  // förslagsrutan: en 6×6-inhägnad bredvid en väg, nära mitten av skärmen. Tryck i den så byggs den där.
  let sugg = null, suggT = 0;
  function findSugg() {
    const { vw, vh } = view();
    const cx = Math.floor((cam.x + vw / 2) / TS), cy = Math.floor((cam.y + vh / 2) / TS);
    let best = null, bd = 1e9;
    for (let y = cy - 9; y <= cy + 9; y++) for (let x = cx - 16; x <= cx + 16; x++) {
      const dd = Math.abs(x + 3 - cx) + Math.abs(y + 3 - cy) * 1.5; if (dd >= bd) continue;
      // hela rutan ska synas: under toppraden, ovanför byggpaletten och innanför notchen och knapparna
      const sx = (x * TS - cam.x) * cam.z, sy = (y * TS - cam.y) * cam.z;
      if (sy < 28 || sy + 6 * TS * cam.z > buildTop - 4 || sx < ui.safeL + 4 || sx + 6 * TS * cam.z > ui.W - ui.safeR - 64) continue;
      const r = canEnclose(s, x, y, 6, 6, fence);
      if (!(r.ok || r.money)) continue;
      const gt = previewGate(s, x, y, 6, 6); if (!gt) continue;
      best = { x, y, w: 6, h: 6, gt }; bd = dd;
    }
    return best;
  }
  function drawSugg(c) {
    if (drag?.rect) return;
    if (!sugg || ui.t - suggT > 0.6) { sugg = findSugg(); suggT = ui.t; }
    if (!sugg) return;
    const { x, y, w, h } = sugg, on = Math.floor(ui.t * 2) % 2 === 0;
    c.fillStyle = 'rgba(134,192,74,0.18)'; c.fillRect(x * TS, y * TS, w * TS, h * TS);
    c.strokeStyle = on ? '#a8d65a' : '#fff8ec'; c.lineWidth = 1;
    c.setLineDash([4, 3]); c.strokeRect(x * TS + 1.5, y * TS + 1.5, w * TS - 3, h * TS - 3); c.setLineDash([]);
    drawGateMark(c, sugg.gt, ui.t);
    text(c, L(['Tap here or drag your own', 'Tryck här eller dra en egen']), (x + w / 2) * TS, (y + h / 2) * TS - 4, { align: 'center', color: '#fff8ec', shadow: '#2a1c1e' });
  }
  // rött ! över inhägnader där dinosaurierna saknar mat, och var guiden ska peka (skärmläge)
  function drawHungry(c, t) {
    let first = null;
    for (const e of s.encs) {
      if (!s.dinos.some((d) => d.enc === e.id)) continue;
      const tr = s.objs.find((o) => o.k === 'trough' && o.enc === e.id);
      const sx = (e.x * TS - cam.x) * cam.z, sy = (e.y * TS - cam.y) * cam.z;
      if (!first) { first = e; ui.named.set('w_enc', { x: Math.round(sx) + 4, y: Math.round(sy) + 4, w: e.w * TS - 8, h: e.h * TS - 8 }); if (tr) ui.named.set('w_trough', { x: Math.round((tr.x * TS - cam.x) * cam.z) - 2, y: Math.round((tr.y * TS - cam.y) * cam.z) - 6, w: TS + 4, h: TS + 8 }); }
      // rött ! också när hemmet (marken) är under hälften, efter guiden (rapport 2, r2m1)
      const per = Object.values(sim.env?.get(e.id)?.per || {}), home = per.length ? per.reduce((a, p) => a + p.biome, 0) / per.length : 1;
      if (tr && tr.amt > 0 && (home >= 0.5 || !G.guide?.isDone?.())) continue;
      const bx = Math.round((e.x + e.w / 2) * TS) - 4, by = e.y * TS - 14 - Math.round(Math.abs(Math.sin(t * 4)) * 3);
      c.fillStyle = '#2a1c1e'; c.fillRect(bx - 1, by - 1, 10, 14);
      c.fillStyle = '#c23e3a'; c.fillRect(bx, by, 8, 12);
      c.fillStyle = '#fff8ec'; c.fillRect(bx + 3, by + 2, 2, 5); c.fillRect(bx + 3, by + 9, 2, 2);
    }
  }

  // nivå upp (rapportens del 21): mätaren fylls, siffran hoppar och stjärnor faller, sedan kommer rutan
  let lvlFx = null;
  game.levelFx = (lvl) => { lvlFx = { t: 0, lvl, stars: Array.from({ length: 36 }, (_, i) => ({ x: ((i * 61) % 100) / 100, d: (i % 7) * 0.09, v: 70 + (i * 37) % 50, c: i % 3 })) }; };
  function drawLvlFx(c, dt) {
    if (!lvlFx) return;
    // kläckscenen får spela klart först: nivån firas när den stängs (rapport 2, r2a1)
    if (G.menus.open === 'hatch') { lvlFx.t = 0; return; }
    lvlFx.t += dt;
    const t = lvlFx.t;
    for (const p of lvlFx.stars) {
      const tt = t - 0.35 - p.d; if (tt < 0) continue;
      const x = Math.round(ui.safeL + p.x * (ui.W - ui.safeL - ui.safeR)), y = Math.round(-6 + tt * p.v);
      if (y > ui.H) continue;
      c.fillStyle = ['#f6d050', '#fff0a0', '#e8a040'][p.c];
      c.fillRect(x - 2, y, 5, 1); c.fillRect(x, y - 2, 1, 5); c.fillRect(x - 1, y - 1, 3, 3);
      if (Math.floor(tt * 8 + p.c) % 2 === 0) { c.fillStyle = '#fff8ec'; c.fillRect(x, y, 1, 1); }
    }
    if (t > 1.35) { const lv = lvlFx.lvl; lvlFx = null; G.menus.show('level', lv); }
  }

  // ---------- HUD ----------
  function drawHud(c, dt) {
    const L0 = ui.safeL + 4, R0 = ui.W - ui.safeR - 4;
    if (visit) { visit.hud(c, L0, R0, mode); if (mode === 'build') drawBuild(c, L0, R0 - 30); drawToasts(c, dt); return; }
    // överst: pengar, bärnsten, nivå, betyg, gäster
    nine(c, 'panel_dark', L0, 3, 236, 22);
    icon(c, 'coin', L0 + 4, 6); text(c, num(s.cash), L0 + 22, 10, { color: '#fff0a0', big: true });
    icon(c, 'amber', L0 + 76, 6); text(c, num(s.amber), L0 + 94, 10, { color: '#f6c070', big: true });
    // nivån med xp-mätare
    const lx = L0 + 128;
    nine(c, 'slot', lx, 6, 50, 16);
    // under firandet: mätaren fylls till fullt, sedan hoppar den nya siffran
    const fx = lvlFx && lvlFx.t < 1.35, fill = fx ? Math.min(1, lvlFx.t / 0.35) : null;
    const hop = fx && lvlFx.t > 0.35 && lvlFx.t < 0.75 ? -Math.round(Math.sin((lvlFx.t - 0.35) / 0.4 * Math.PI) * 4) : 0;
    text(c, L(['Lv {0}', 'Nv {0}'], fx && lvlFx.t < 0.35 ? s.lvl - 1 : s.lvl), lx + 4, 9 + hop, { color: fx && lvlFx.t >= 0.35 ? '#a04cc0' : C.ink });
    bar(c, lx + 4, 16, 42, fx ? (lvlFx.t < 0.6 ? fill : 0) : s.lvl >= MAX_LEVEL ? 1 : s.xp / xpFor(s.lvl), '#a874d0', 4);
    ui.hit(lx, 6, 50, 16, () => G.menus.show('progress'));
    icon(c, 'guest', L0 + 182, 6); text(c, String(sim.guests.length), L0 + 199, 10, { color: '#fff8ec' });
    icon(c, 'star', L0 + 212, 6); text(c, String(s.stats.rating), L0 + 228, 10, { color: '#fff8ec' }, true);
    ui.hit(L0 + 180, 4, 56, 20, () => G.menus.show('park'));
    // höger kolumn, med ett ord under varje knapp
    const bs = 24, gap = 3, pitch = bs + gap + 9;
    const egRdy = s.incub.some((x) => x && Date.now() >= x.t0 + x.dur);
    const waiting = s.dinos.some((d) => !d.enc);
    const col = [
      ['build', () => { game.setMode(mode === 'build' ? 'play' : 'build'); }, { active: mode === 'build', name: 'btn_build', color: mode === 'build' ? 'green' : 'yellow', label: L(['hud|Build', 'Bygg']) }],
      ['hatchery', () => G.menus.show('hatchery'), { dot: egRdy || waiting || (s.eggs.length > 0 && s.incub.some((x) => !x)), name: 'btn_hatchery', label: L(['hud|Hatch', 'Kläck']) }],
      ['research', () => G.menus.show('research'), { dot: G.canResearch?.(), name: 'btn_research', label: L(['hud|Lab', 'Labb']) }],
      ['book', () => G.menus.show('book'), { name: 'btn_book', label: L(['hud|Book', 'Bok']) }],
      ['shop', () => G.openShop(), { name: 'btn_shop', label: L(['hud|Shop', 'Butik']) }],
    ];
    col.forEach(([ic, f, o], i) => iconButton(c, R0 - bs, 3 + i * pitch, bs, ic, f, o));
    const row2 = [
      ['menu', () => G.openPause(), { name: 'btn_menu', label: L(['hud|Menu', 'Meny']) }],
      ['gift', () => G.menus.show('daily'), { dot: G.dailyReady?.(), name: 'btn_gift', label: L(['hud|Gift', 'Gåva']) }],
      ['friends', () => G.menus.show('friends'), { name: 'btn_friends', dot: G.friendDot?.(), label: L(['hud|Friends', 'Vänner']), labelMax: 40 }],
      [sim.speed > 1 ? 'speed' : 'play', () => { sim.speed = sim.speed > 1 ? 1 : 2; }, { name: 'btn_speed', active: sim.speed > 1, label: sim.speed > 1 ? '2×' : L(['hud|Speed', 'Fart']) }],
      // dagens uppdrag visas efter guiden (rapportens del 24)
      ...(G.guide?.isDone?.() ? [['trophy', () => G.menus.show('quests'), { name: 'btn_quests', dot: questDot(s), label: L(['hud|Tasks', 'Uppdrag']), labelMax: 40 }]] : []),
      // utgrävningarna från nivå 4 (rapport 2, r2s1)
      ...(digOpen(s) && G.guide?.isDone?.() ? [['dig', () => G.menus.show('dig'), { name: 'btn_dig', dot: !s.dig || digReady(s), label: L(['hud|Dig', 'Gräv']) }]] : []),
    ];
    row2.forEach(([ic, f, o], i) => iconButton(c, R0 - 2 * bs - gap, 3 + i * pitch, bs, ic, f, { ...o, labelAlign: 'right' }));
    drawAlarm(c, L0);
    // utgrävningarna: säg till en gång när de öppnar och när teamet är hemma (rapport 2, r2s1)
    if (digOpen(s) && G.guide?.isDone?.() && !G.menus.open) {
      if (!s.digSeen) { s.digSeen = 1; game.toast(['New: dig sites! Tap Dig and send a team.', 'Nytt: utgrävningar! Tryck på Gräv och skicka ett team.'], 5); }
      else if (s.dig && !s.dig.told && digReady(s)) { s.dig.told = 1; game.toast(L(['The dig team is back from {0}! Tap Dig.', 'Grävteamet är tillbaka från {0}! Tryck på Gräv.'], L(SITES[s.dig.site].n)), 5); }
    }
    // nästa mål längst ner till vänster
    if (mode !== 'build') drawGoal(c, L0);
    else drawBuild(c, L0, R0 - 2 * bs - 2 * gap);
    drawToasts(c, dt);
    drawLvlFx(c, dt);
  }
  // rymningslarmet: en röd lampa som blinkar under toppraden, texten och «Visa»
  function drawAlarm(c, L0) {
    const d = s.dinos.find((q) => q.loose); if (!d) return;
    const on = Math.floor(ui.t * 3) % 2 === 0, y = 28, msg = L(['Escape! Tap {0} to catch it', 'Rymning! Tryck på {0} för att fånga den'], d.name);
    const w = Math.min(ui.W - L0 - 70 - ui.safeR, tw(msg) + 80);
    nine(c, 'tooltip', L0, y, w, 26);
    c.fillStyle = on ? '#e8604c' : '#7a2a26'; c.fillRect(L0 + 5, y + 8, 10, 10); c.fillStyle = on ? '#ffd0c0' : '#a84038'; c.fillRect(L0 + 7, y + 10, 3, 3);
    text(c, fit(msg, w - 80), L0 + 20, y + 9, { color: C.red });
    button(c, L0 + w - 52, y + 2, 48, 22, L(['Show', 'Visa']), () => game.center(d.x, d.y - 10), { color: 'red', name: 'alarm_show' });
  }
  function drawToasts(c, dt) {
    let ty = mode === 'build' ? buildTop - 3 : ui.H - 32 - ui.safeB;
    for (let i = toasts.length - 1; i >= 0; i--) {
      const m = toasts[i]; m.life -= dt;
      const lines = wrap(m.s, ui.W - 110).slice(0, 3), w0 = Math.min(ui.W - 90, Math.max(...lines.map((l) => tw(l))) + 16), h0 = lines.length * 10 + 5;
      nine(c, 'tooltip', (ui.W - w0) >> 1, ty - h0 + 1, w0, h0);
      lines.forEach((l, k) => text(c, l, ui.W >> 1, ty - h0 + 5 + k * 10, { align: 'center', color: C.ink }));
      // pil ned mot målraden från den nedersta lappen
      if (m.pil === 'goal' && i === toasts.length - 1 && mode !== 'build') {
        const tx0 = (ui.W - w0) >> 1, gx = Math.max(tx0 + 8, Math.min(tx0 + w0 - 8, ui.safeL + 4 + 60)), bob = Math.round(Math.abs(Math.sin(ui.t * 5)));
        c.fillStyle = '#2a1c1e'; for (let k = 0; k < 4; k++) c.fillRect(gx - 4 + k, ty + 1 + k + bob, 9 - 2 * k, 1);
        c.fillStyle = '#f6d050'; for (let k = 0; k < 3; k++) c.fillRect(gx - 3 + k, ty + 1 + k + bob, 7 - 2 * k, 1);
      }
      ty -= h0 + 2;
    }
    toasts = toasts.filter((m) => m.life > 0);
  }
  function drawGoal(c, L0) {
    const G0 = GOALS[s.goalIdx];
    const w = Math.min(250, ui.W - 120);
    const y = ui.H - 26 - ui.safeB;
    if (!G0) { nine(c, 'panel', L0, y, w, 22); text(c, fit(L(['Every goal done! Hatch them all.', 'Alla mål klara! Kläck alla arter.']), w - 12), L0 + 6, y + 8); return; }
    nine(c, s.goalDone ? 'btn_green' : 'panel', L0, y, w, 22);
    // blinkar en gång (två korta blixtar) första gången målraden syns efter att målet nåtts
    if (goalFlash === -1) goalFlash = ui.t;
    if (goalFlash > 0 && s.goalDone) { const ft = ui.t - goalFlash; if (ft < 1.2 && Math.floor(ft * 5) % 2 === 0) { c.fillStyle = 'rgba(255,248,236,0.55)'; c.fillRect(L0 + 2, y + 2, w - 4, 18); } else if (ft >= 1.2) goalFlash = 0; }
    icon(c, s.goalDone ? 'trophy' : 'flag', L0 + 4, y + 3);
    // hur långt man kommit (t.ex. 2/3 soptunnor), när målet har en räknare
    const pr = !s.goalDone && G0.prog ? G0.prog(s) : null;
    const rw = (pr ? `${Math.min(pr[0], pr[1])}/${pr[1]}  ` : '') + rewardText(G0.reward);
    const rww = tw(rw);
    text(c, fit(L(G0.n), w - rww - 32), L0 + 22, y + 8, { color: s.goalDone ? C.cream : C.ink });
    text(c, rw, L0 + w - 6, y + 8, { align: 'right', color: s.goalDone ? '#fff0a0' : C.ink2 });
    ui.named.set('goal', { x: L0, y, w, h: 22 });
    ui.hit(L0, y, w, 22, () => { if (s.goalDone) { const r = sim.act('claimGoal'); if (r.ok) { G.guideEvent?.('goal_claim'); const nx = GOALS[s.goalIdx]; G.reward(r.reward, L(['Goal reached!', 'Målet nått!']), nx ? L(['Next: {0}', 'Nästa: {0}'], L(nx.n)) : null, nx ? () => game.showGoal(nx) : null); } } else G.menus.show('progress'); });
  }
  const rewardText = (r) => [r.cash ? '+' + num(r.cash) + '¤' : '', r.amber ? '+' + r.amber + '◆' : '', r.egg ? '+🥚' : ''].filter(Boolean).join(' ').replace('🥚', L(['egg', 'ägg']));
  game.rewardText = rewardText;

  // byggpaletten längst ner
  // Byggpaletten längst ner, ovanför hemlinjen. Flikarna har text. I fliken Inhägnader ligger staketvalet
  // (trä/sten/stål) i en egen rad överst, så att det alltid syns. Verktygsraden bläddras med < > när den är för lång.
  const toolOff = {};
  game.setFence = (lv) => { fence = lv; };
  // «Visa var»: öppnar stället där nästa mål görs
  function buildTool(k) {
    const tb = BUILD_TABS.find((x) => x.keys.includes(k));
    mode = 'build'; tab = tb ? tb.id : tab; tool = null; ghost = null; drag = null; toolOff[tab] = 0;
    if (BUILD[k] && !(BUILD[k].lvl > s.lvl)) tool = k;
    G.guideEvent?.('build_open');
  }
  game.showGoal = (g) => {
    const withDino = s.encs.find((e) => s.dinos.some((d) => d.enc === e.id));
    const go = {
      g_enc: () => game.openFence(1), g_kiosk: () => buildTool('kiosk_snack'), g_bin: () => buildTool('bin'), g_nest: () => buildTool('nest'),
      g_lab: () => (s.lvl >= 2 ? buildTool('lab') : G.menus.show('progress')), g_research: () => G.menus.show('research'), g_staff: () => G.menus.show('staff'),
      g_feed: () => (withDino ? G.menus.show('enc', withDino.id) : G.menus.show('hatchery')),
      g_guests: () => G.menus.show('park'), g_guests50: () => G.menus.show('park'), g_rating4: () => G.menus.show('park'),
    }[g.id] || (() => G.menus.show('hatchery'));
    go();
  };
  game.openFence = (lv) => { mode = 'build'; tab = 'enc'; tool = 'enclosure'; ghost = null; drag = null; toolOff.enc = 0; if (lv && !(FENCES[lv].need && !s.research.done.includes(FENCES[lv].need))) fence = lv; G.guideEvent?.('build_open'); };
  function drawBuild(c, L0, R1) {
    const encTab = tab === 'enc';
    const h = encTab ? 74 : 56, y = ui.H - h - 2 - ui.safeB, w = R1 - L0;
    buildTop = y - 18;
    nine(c, 'panel', L0, y, w, h);
    ui.block(L0, y, w, h);
    // flikar: med text när de får plats, annars ikon (och text på den valda)
    const tabs = [...BUILD_TABS, { id: 'land', n: ['Land', 'Mark'], icon: 'land' }, { id: 'tools', n: ['Remove', 'Riv'], icon: 'bulldoze' }];
    const avail = w - 30, labs = tabs.map((tb) => L(tb.n));
    let wd = labs.map((l) => Math.max(22, tw(l) + 10)), kind = 'text';
    const sum = (a) => a.reduce((p, q) => p + q, 0) + 2 * (a.length - 1);
    if (sum(wd) > avail) { wd = tabs.map((tb, i) => (tb.id === tab ? Math.max(22, tw(labs[i]) + 24) : 22)); kind = 'mix'; }
    if (sum(wd) > avail) { wd = tabs.map(() => 22); kind = 'icon'; }
    let tx0 = L0 + 4;
    tabs.forEach((tb, i) => {
      const x = tx0, tw1 = wd[i], on = tab === tb.id;
      nine(c, on ? 'tab_on' : 'tab', x, y - 18, tw1, 20);
      if (kind === 'text') text(c, labs[i], x + (tw1 >> 1), y - 11, { align: 'center', color: C.ink });
      else if (kind === 'mix' && on) { icon(c, tb.icon, x + 3, y - 16); text(c, labs[i], x + 21, y - 11, { color: C.ink }); }
      else icon(c, tb.icon, x + 3, y - 16);
      ui.named.set('tab_' + tb.id, { x, y: y - 18, w: tw1, h: 20 });
      ui.hit(x, y - 18, tw1, 20, () => { tab = tb.id; tool = null; toolOff[tb.id] = 0; if (tb.id === 'land') tool = 'land'; if (tb.id === 'tools') tool = 'bulldoze'; G.guideEvent?.('tab:' + tb.id); });
      tx0 += tw1 + 2;
    });
    const cur = tabs.find((x) => x.id === tab);
    if (kind === 'icon') text(c, L(cur.n), tx0 + 4, y - 12, { color: C.cream, shadow: C.dark, big: true });
    let keys = cur.keys ? cur.keys.filter((k) => (!BUILD[k]?.event || vinterNu() || s.gratis?.[k] > 0) && (!BUILD[k]?.reward || (s.statyer || []).length)) : [];
    if (tab === 'enc') keys = ['enclosure', ...Object.keys(TERRAIN).map((k) => 'ter_' + k), ...keys.slice(1)];
    if (tab === 'land') { text(c, L(['Tap the yellow land to buy it: {0} coins', 'Tryck på den gula marken för att köpa: {0} mynt'], num(nextLandCost(s))), L0 + 8, y + 10); text(c, L(['More land = room for bigger enclosures.', 'Mer mark = plats för större inhägnader.']), L0 + 8, y + 22, { color: C.ink2 }); }
    if (tab === 'tools') { text(c, L(['Tap something to remove it (you get 40 % back).', 'Tryck på något för att riva det (du får 40 % tillbaka).']), L0 + 8, y + 10); text(c, L(['Removing a fence lets its dinosaurs out to the hatchery.', 'Rivs ett staket går dinosaurierna tillbaka till kläckeriet.']), L0 + 8, y + 22, { color: C.ink2 }); }
    let ry = y + 5;
    // staketvalet överst i fliken Inhägnader
    if (encTab) {
      const lab = L(['Fence:', 'Staket:']);
      text(c, lab, L0 + 8, ry + 6, { color: C.ink });
      let fx = L0 + 8 + tw(lab) + 5;
      const short = { 1: ['Wood', 'Trä'], 2: ['Stone', 'Sten'], 3: ['Steel', 'Stål'] };
      for (const lv of [1, 2, 3]) {
        const F = FENCES[lv], locked = F.need && !s.research.done.includes(F.need);
        const lb = `${L(short[lv])} ${F.cost}`, bw = Math.max(44, tw(lb) + (locked ? 26 : 12));
        button(c, fx, ry, bw, 20, lb, () => {
          if (locked) { game.toast(['Research it in the lab first', 'Forska fram den i labbet först']); play('fel'); return; }
          fence = lv; if (tool !== 'enclosure') game.setTool('enclosure');
        }, { color: fence === lv ? 'green' : 'yellow', icon: locked ? 'lock' : null, big: false, name: 'fence_' + lv });
        fx += bw + 3;
      }
      // vem behöver vad: en väntande dinosaurie som behöver starkare staket, annars vad det valda staketet räcker till
      const need = s.dinos.find((d) => !d.enc && SPECIES[d.sp].fence > fence);
      const info = need ? L(['{0} needs a {1}', '{0} behöver {1}'], L(SPECIES[need.sp].n), lower(L(FENCES[SPECIES[need.sp].fence].n)))
        : L(fence === 1 ? ['For small dinosaurs', 'För små dinosaurier'] : fence === 2 ? ['For medium dinosaurs', 'För mellanstora dinosaurier'] : ['For big and dangerous dinosaurs', 'För stora och farliga dinosaurier']);
      if (R1 - fx - 10 > 30) text(c, fit(info, R1 - fx - 10), fx + 4, ry + 6, { color: need ? C.red : C.ink2 });
      ry += 23;
    }
    // verktygsraden
    const sw = 30, step = sw + 3, rowX = L0 + 6, rowW = w - 12;
    const full = keys.length * step - 3, over = full > rowW;
    // bläddringspilarna är 26 bildpunkter breda (44 pt), rapport 2 r2u6
    const inX = over ? rowX + 28 : rowX, inW = over ? rowW - 56 : rowW;
    const maxOff = Math.max(0, full - inW);
    let off = Math.max(0, Math.min(maxOff, toolOff[tab] || 0)); toolOff[tab] = off;
    if (over && keys.length) {
      const page = Math.max(step, Math.floor(inW / step) * step - step);
      button(c, rowX, ry, 26, 30, '<', () => { toolOff[tab] = Math.max(0, off - page); }, { disabled: off <= 0, name: 'tools_prev' });
      button(c, rowX + rowW - 26, ry, 26, 30, '>', () => { toolOff[tab] = Math.min(maxOff, off + page); }, { disabled: off >= maxOff, name: 'tools_next' });
    }
    ui.clip(c, inX, ry - 1, inW, 32);
    let x = inX - off;
    for (const k of keys) {
      if (x + sw < inX || x > inX + inW) { x += step; continue; }
      const isTer = k.startsWith('ter_'), b = isTer ? null : BUILD[k];
      const name = isTer ? TERRAIN[k.slice(4)].n : b.n;
      const locked = b && ((b.lvl && s.lvl < b.lvl) || (b.need && !s.research.done.includes(b.need)));
      const sel = tool === k;
      nine(c, sel ? 'btn_green' : 'slot', x, ry, sw, 30);
      if (b?.reward && s.statyer?.[0]) c.drawImage(dinoIconGold(s.statyer[0]), 0, 2, 24, 18, x + 3, ry + 2, 24, 18); else icon(c, isTer ? TERRAIN[k.slice(4)].icon : b.icon, x + 7, ry + 3);
      const cost = k === 'enclosure' ? FENCES[fence].cost + '/' : b?.reward ? '×' + (s.statyer || []).length : s.gratis?.[k] > 0 ? L(['Free', 'Gratis']) : String(toolCost(k) ?? '');
      text(c, cost, x + sw / 2, ry + 21, { align: 'center', color: sel ? C.cream : C.ink2 });
      if (locked) { c.fillStyle = 'rgba(255,244,220,0.6)'; c.fillRect(x, ry, sw, 30); icon(c, 'lock', x + 7, ry + 5); }
      ui.named.set('tool_' + k, { x, y: ry, w: sw, h: 30 });
      ui.hit(x, ry, sw, 30, () => {
        if (locked) { game.toast(b.lvl && s.lvl < b.lvl ? L(['Unlocks at park level {0}', 'Låses upp på parknivå {0}'], b.lvl) : ['Research it in the lab first', 'Forska fram den i labbet först']); play('fel'); return; }
        game.setTool(k); game.toast(L(name), 1.4);
      });
      x += step;
    }
    ui.unclip(c);
    const hy = ry + 35;
    if (tool === 'enclosure') text(c, fit(L(['Drag to draw the enclosure next to a path – the gate goes by the path', 'Dra en inhägnad bredvid en väg – grinden hamnar mot vägen']), w - 16), L0 + 8, hy, { color: C.ink2 });
    else if (tool === 'path') text(c, L(['Drag along the ground to lay a path', 'Dra över marken för att lägga väg']), L0 + 8, hy, { color: C.ink2 });
    else if (tool?.startsWith('ter_')) text(c, L(['Paint the ground inside an enclosure', 'Måla marken i en inhägnad']), L0 + 8, hy, { color: C.ink2 });
    else if (tool && BUILD[tool]?.reward) text(c, fit(`${L(BUILD[tool].n)}${s.statyer?.[0] ? ': ' + L(SPECIES[s.statyer[0]].n) : ''} · ` + L(['tap the map to place', 'tryck på kartan för att ställa ut']), w - 16), L0 + 8, hy, { color: C.ink2 });
    else if (tool && BUILD[tool]) text(c, fit(`${L(BUILD[tool].n)} · ${num(BUILD[tool].cost)} · ` + L(['tap the map to place', 'tryck på kartan för att ställa ut']), w - 16), L0 + 8, hy, { color: C.ink2 });
    // stäng
    iconButton(c, R1 - 24, y - 21, 23, 'check', () => game.setMode('play'), { color: 'green', name: 'build_done' });
  }
  return game;
}
