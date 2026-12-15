// Spelskärmen: kameran över parken, HUD:en, byggläget och tryck på kartan. Rutorna (paneler) ligger i menus.js.
import { ui, C, text, tw, fit, wrap, button, iconButton, icon, nine, bar, stars, panel, slot } from './gui.js';
import { L, num } from './i18n.js';
import { BUILD, BUILD_TABS, FENCES, TERRAIN, GOALS, SPECIES, xpFor, MAX_LEVEL, MAP_W, MAP_H } from './data.js';
import { TS, idx, inMap, Wof, canPlace, canEnclose, encCost, encAt, objAt, buyablePlots, nextLandCost, plotOf, plotRect, interior, plotBuyable } from './world.js';
import { drawWorld } from './render.js';
import { objCanvas } from './art/world.js';
import { play } from './sound.js';

export function makeGame(G, opts = {}) {
  // opts.visit: besök i en väns park (samspel.js). Då är s/sim parkens kopia och visit sköter uppdateringen.
  const visit = opts.visit || null;
  const s = visit ? visit.s : G.s, sim = visit ? visit.sim : G.sim;
  const g0 = s.objs.find((o) => o.k === 'gate');
  const cam = { x: (g0 ? (g0.x + 1.5) * TS : 400) - (ui.W >> 1), y: (g0 ? (g0.y + 2) * TS : 300) - ui.H, z: 1 };
  let mode = 'play', tab = 'path', tool = null, fence = 1;
  let drag = null, ghost = null, pops = [], toasts = [], selDino = null;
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
  game.toast = (m, life = 2.6) => { const str = Array.isArray(m) ? L(m) : String(m); toasts = toasts.filter((x) => x.s !== str); toasts.push({ s: str, life }); if (toasts.length > 3) toasts.shift(); };
  game.pop = (p) => pops.push({ ...p, life: 1.4 });

  // ---------- bygga ----------
  game.setMode = (m) => { mode = m; tool = null; ghost = null; drag = null; if (m === 'build') G.guideEvent?.('build_open'); };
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
    const c = canPlace(s, tool, x, y);
    if (commit) {
      const r = sim.act('build', tool, x, y);
      if (r.ok) { G.guideEvent?.('built:' + tool); if (b.cat === 'shop' || b.cat === 'core') { tool = null; } }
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
        if (!d.moved) { x = tx - 2; y = ty - 2; w = 6; h = 6; }
        const r = sim.act('enclose', x, y, w, h, fence);
        if (r.ok) { G.guideEvent?.('built:enclosure'); tool = null; if (!r.e.gate) game.toast(['Lay a path up to the fence – that is where the gate goes.', 'Lägg en väg fram till staketet – där hamnar grinden.'], 5); }
        return;
      }
      if (tool === 'land') {
        const p = plotOf(tx, ty);
        if (inMap(tx, ty) && buyablePlots(s).includes(p) && plotBuyable(p)) G.menus.show('confirm', { title: ['Buy land', 'Köp mark'], text: [`Buy this land for ${num(nextLandCost(s))} coins?`, `Köpa marken för ${num(nextLandCost(s))} mynt?`], ok: () => sim.act('land', p) });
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
      return;
    }
    if (!ghost) return;
    c.globalAlpha = 0.7;
    if (ghost.k && BUILD[ghost.k]?.cat !== 'path') { const im = objCanvas(ghost.k, { frame: 0 }); if (im) c.drawImage(im, ghost.x * TS + Math.round((ghost.w * TS - im.width) / 2), (ghost.y + ghost.h) * TS - im.height); }
    c.globalAlpha = 1;
    c.fillStyle = ghost.ok ? 'rgba(134,192,74,0.4)' : 'rgba(194,62,58,0.45)';
    c.fillRect(ghost.x * TS, ghost.y * TS, ghost.w * TS, ghost.h * TS);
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
    text(c, L(['Lv {0}', 'Nv {0}'], s.lvl), lx + 4, 9, { color: C.ink });
    bar(c, lx + 4, 16, 42, s.lvl >= MAX_LEVEL ? 1 : s.xp / xpFor(s.lvl), '#a874d0', 4);
    ui.hit(lx, 6, 50, 16, () => G.menus.show('progress'));
    icon(c, 'guest', L0 + 182, 6); text(c, String(sim.guests.length), L0 + 199, 10, { color: '#fff8ec' });
    icon(c, 'star', L0 + 212, 6); text(c, String(s.stats.rating), L0 + 228, 10, { color: '#fff8ec' }, true);
    ui.hit(L0 + 180, 4, 56, 20, () => G.menus.show('park'));
    // höger kolumn
    const bs = 24, gap = 3;
    const egRdy = s.incub.some((x) => x && Date.now() >= x.t0 + x.dur);
    const waiting = s.dinos.some((d) => !d.enc);
    const col = [
      ['build', () => { game.setMode(mode === 'build' ? 'play' : 'build'); }, { active: mode === 'build', name: 'btn_build', color: mode === 'build' ? 'green' : 'yellow' }],
      ['hatchery', () => G.menus.show('hatchery'), { dot: egRdy || waiting || (s.eggs.length > 0 && s.incub.some((x) => !x)), name: 'btn_hatchery' }],
      ['research', () => G.menus.show('research'), { dot: G.canResearch?.(), name: 'btn_research' }],
      ['book', () => G.menus.show('book'), { name: 'btn_book' }],
      ['shop', () => G.openShop(), { name: 'btn_shop' }],
    ];
    col.forEach(([ic, f, o], i) => iconButton(c, R0 - bs, 3 + i * (bs + gap), bs, ic, f, o));
    const row2 = [
      ['menu', () => G.openPause(), { name: 'btn_menu' }],
      ['gift', () => G.menus.show('daily'), { dot: G.dailyReady?.(), name: 'btn_gift' }],
      ['friends', () => G.menus.show('friends'), { name: 'btn_friends', dot: G.friendDot?.() }],
      [sim.speed > 1 ? 'speed' : 'play', () => { sim.speed = sim.speed > 1 ? 1 : 2; }, { name: 'btn_speed', active: sim.speed > 1 }],
    ];
    row2.forEach(([ic, f, o], i) => iconButton(c, R0 - 2 * bs - gap, 3 + i * (bs + gap), bs, ic, f, o));
    // nästa mål längst ner till vänster
    if (mode !== 'build') drawGoal(c, L0);
    else drawBuild(c, L0, R0 - 2 * bs - 2 * gap);
    drawToasts(c, dt);
  }
  function drawToasts(c, dt) {
    let ty = mode === 'build' ? ui.H - 74 : ui.H - 46;
    for (let i = toasts.length - 1; i >= 0; i--) {
      const m = toasts[i]; m.life -= dt;
      const lines = wrap(m.s, ui.W - 110).slice(0, 3), w0 = Math.min(ui.W - 90, Math.max(...lines.map((l) => tw(l))) + 16), h0 = lines.length * 10 + 5;
      nine(c, 'tooltip', (ui.W - w0) >> 1, ty - h0 + 1, w0, h0);
      lines.forEach((l, k) => text(c, l, ui.W >> 1, ty - h0 + 5 + k * 10, { align: 'center', color: C.ink }));
      ty -= h0 + 2;
    }
    toasts = toasts.filter((m) => m.life > 0);
  }
  function drawGoal(c, L0) {
    const G0 = GOALS[s.goalIdx];
    const w = Math.min(250, ui.W - 120);
    const y = ui.H - 26;
    if (!G0) { nine(c, 'panel', L0, y, w, 22); text(c, fit(L(['Every goal done! Hatch them all.', 'Alla mål klara! Kläck alla arter.']), w - 12), L0 + 6, y + 8); return; }
    nine(c, s.goalDone ? 'btn_green' : 'panel', L0, y, w, 22);
    icon(c, s.goalDone ? 'trophy' : 'flag', L0 + 4, y + 3);
    text(c, fit(L(G0.n), w - 70), L0 + 22, y + 8, { color: s.goalDone ? C.cream : C.ink });
    const rw = rewardText(G0.reward);
    text(c, rw, L0 + w - 6, y + 8, { align: 'right', color: s.goalDone ? '#fff0a0' : C.ink2 });
    ui.named.set('goal', { x: L0, y, w, h: 22 });
    ui.hit(L0, y, w, 22, () => { if (s.goalDone) { const r = sim.act('claimGoal'); if (r.ok) { G.reward(r.reward, ['Goal reached!', 'Målet nått!']); } } else G.menus.show('progress'); });
  }
  const rewardText = (r) => [r.cash ? '+' + num(r.cash) + '¤' : '', r.amber ? '+' + r.amber + '◆' : '', r.egg ? '+🥚' : ''].filter(Boolean).join(' ').replace('🥚', L(['egg', 'ägg']));
  game.rewardText = rewardText;

  // byggpaletten längst ner
  function drawBuild(c, L0, R1) {
    const h = 52, y = ui.H - h - 2, w = R1 - L0;
    nine(c, 'panel', L0, y, w, h);
    ui.block(L0, y, w, h);
    // flikar
    const tabs = [...BUILD_TABS, { id: 'land', n: ['Land', 'Mark'], icon: 'land' }, { id: 'tools', n: ['Remove', 'Riv'], icon: 'bulldoze' }];
    const tw0 = 22;
    tabs.forEach((tb, i) => {
      const x = L0 + 4 + i * (tw0 + 2);
      nine(c, tab === tb.id ? 'tab_on' : 'tab', x, y - 18, tw0, 20);
      icon(c, tb.icon, x + 3, y - 16);
      ui.named.set('tab_' + tb.id, { x, y: y - 18, w: tw0, h: 20 });
      ui.hit(x, y - 18, tw0, 20, () => { tab = tb.id; tool = null; if (tb.id === 'land') tool = 'land'; if (tb.id === 'tools') tool = 'bulldoze'; G.guideEvent?.('tab:' + tb.id); });
    });
    const cur = tabs.find((x) => x.id === tab);
    text(c, L(cur.n), L0 + 6 + tabs.length * (tw0 + 2) + 4, y - 12, { color: C.cream, shadow: C.dark, big: true });
    let keys = cur.keys ? [...cur.keys] : [];
    if (tab === 'enc') keys = ['enclosure', ...Object.keys(TERRAIN).map((k) => 'ter_' + k), ...keys.slice(1)];
    if (tab === 'land') { text(c, L(['Tap the yellow land to buy it: {0} coins', 'Tryck på den gula marken för att köpa: {0} mynt'], num(nextLandCost(s))), L0 + 8, y + 10); text(c, L(['More land = room for bigger enclosures.', 'Mer mark = plats för större inhägnader.']), L0 + 8, y + 22, { color: C.ink2 }); }
    if (tab === 'tools') { text(c, L(['Tap something to remove it (you get 40 % back).', 'Tryck på något för att riva det (du får 40 % tillbaka).']), L0 + 8, y + 10); text(c, L(['Removing a fence lets its dinosaurs out to the hatchery.', 'Rivs ett staket går dinosaurierna tillbaka till kläckeriet.']), L0 + 8, y + 22, { color: C.ink2 }); }
    // stängsel-nivå för inhägnaden
    const sw = 30, startX = L0 + 6;
    const sc = ui.scroll('buildbar', startX, y + 4, w - 12, h - 8, 0);
    let x = startX;
    for (const k of keys) {
      const isTer = k.startsWith('ter_'), b = isTer ? null : BUILD[k];
      const name = isTer ? TERRAIN[k.slice(4)].n : b.n;
      const locked = b && ((b.lvl && s.lvl < b.lvl) || (b.need && !s.research.done.includes(b.need)));
      const sel = tool === k;
      nine(c, sel ? 'btn_green' : 'slot', x, y + 5, sw, 30);
      icon(c, isTer ? TERRAIN[k.slice(4)].icon : b.icon, x + 7, y + 8);
      const cost = k === 'enclosure' ? FENCES[fence].cost + '/' : String(toolCost(k) ?? '');
      text(c, cost, x + sw / 2, y + 26, { align: 'center', color: sel ? C.cream : C.ink2 });
      if (locked) { c.fillStyle = 'rgba(255,244,220,0.6)'; c.fillRect(x, y + 5, sw, 30); icon(c, 'lock', x + 7, y + 10); }
      ui.named.set('tool_' + k, { x, y: y + 5, w: sw, h: 30 });
      ui.hit(x, y + 5, sw, 30, () => {
        if (locked) { game.toast(b.lvl && s.lvl < b.lvl ? L(['Unlocks at park level {0}', 'Låses upp på parknivå {0}'], b.lvl) : ['Research it in the lab first', 'Forska fram den i labbet först']); play('fel'); return; }
        game.setTool(k); game.toast(L(name), 1.4);
      });
      x += sw + 3;
    }
    // staketnivån när inhägnaden är vald
    if (tool === 'enclosure') {
      const fx = Math.max(x + 6, R1 - 98);
      for (const lv of [1, 2, 3]) {
        const F = FENCES[lv], locked = F.need && !s.research.done.includes(F.need);
        button(c, fx + (lv - 1) * 32, y + 6, 30, 28, '', () => { if (locked) { game.toast(['Research it in the lab first', 'Forska fram den i labbet först']); return; } fence = lv; }, { color: fence === lv ? 'green' : 'yellow', icon: locked ? 'lock' : 'fence', sub: lv === 1 ? L(['wood', 'trä']) : lv === 2 ? L(['stone', 'sten']) : L(['steel', 'stål']) });
      }
      text(c, L(['Drag to draw the enclosure', 'Dra för att rita inhägnaden']), L0 + 8, y + 40, { color: C.ink2 });
    } else if (tool === 'path') text(c, L(['Drag along the ground to lay a path', 'Dra över marken för att lägga väg']), L0 + 8, y + 40, { color: C.ink2 });
    else if (tool?.startsWith('ter_')) text(c, L(['Paint the ground inside an enclosure', 'Måla marken i en inhägnad']), L0 + 8, y + 40, { color: C.ink2 });
    else if (tool && BUILD[tool]) text(c, fit(`${L(BUILD[tool].n)} · ${num(BUILD[tool].cost)} · ` + L(['tap the map to place', 'tryck på kartan för att ställa ut']), w - 16), L0 + 8, y + 40, { color: C.ink2 });
    // stäng
    iconButton(c, R1 - 4 - 0, y - 18, 20, 'check', () => game.setMode('play'), { color: 'green', name: 'build_done' });
  }
  return game;
}
