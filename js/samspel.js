// SPELA IHOP (idén: «man ska kunna spela två och två» och «besöka andra spelares parker som gäst och gå runt»).
// Servern och vänkoderna är samma som i Pixel Pizza (samspel/, js/vanner.js). Så här blir det i djurparken:
//  · Värden: ens egen park körs som vanligt. När någon kommer in skickas sparfilen (init) och sedan läget 5 ggr/s
//    (gäster, dinosaurier, personal, tråg, besökarna). Ändras kartan skickas sparfilen om.
//  · Vän (roll 'van'): går omkring i parken och kan bygga. Byggena skickas som handlingar {t:'act'} och värden kör
//    dem med samma sim.act som sina egna, så allt fungerar för två.
//  · Främling (roll 'gast'): går omkring som gäst och tittar, men kan inte ändra något.
//  · Alla besökare syns som figurer med namnskylt hos alla. Tryck på en väg = gå dit.
//  · Demovännen (DEMO_KOD) står alltid öppen och körs lokalt, så att granskaren kan prova utan en andra spelare.
// Apple 1.2: genererade namn utan fritext, blockera, anmäl, dölj, och kontakten hello@8bitcat.io.
import { makeVanner, visaKod } from './vanner.js';
import { ui, C, text, tw, fit, para, button, iconButton, icon, nine, slot } from './gui.js';
import { L, LANG } from './i18n.js';
import { SERVER, DEMO_KOD } from './config.js';
import { makeSim, fixSave } from './sim.js';
import { TS, inMap, isWalk, findPath, Wof, rebuild } from './world.js';
import { invalidateGround } from './render.js';
import { person, randomLook } from './art/world.js';
import { hash } from './art/kit.js';
import { play } from './sound.js';

const FORNAMN = ['Alex', 'Sam', 'Kim', 'Noa', 'Liv', 'Max', 'Mia', 'Leo', 'Ida', 'Eli', 'Ada', 'Ben', 'Zoe', 'Tom', 'Ana', 'Jon', 'Emil', 'Lea', 'Otto', 'Vera', 'Nils', 'Ivy', 'Hugo', 'Elsa', 'Theo', 'Juno', 'Milo', 'Rosa'];
const ORD = ['Raptor', 'Rex', 'Trike', 'Stego', 'Ptero', 'Fossil', 'Amber', 'Fern', 'Claw', 'Egg', 'Spike', 'Dino'];
export const genNamn = (rnd = Math.random) => `${FORNAMN[(rnd() * FORNAMN.length) | 0]} ${ORD[(rnd() * ORD.length) | 0]} ${10 + ((rnd() * 90) | 0)}`;
// handlingar som en vän får göra i värdens park
const VAN_ACT = new Set(['path', 'build', 'enclose', 'terrain', 'bulldoze', 'feed']);
const BUILT = { path: ['laid a path', 'lade en väg'], build: ['built something', 'byggde något'], enclose: ['built an enclosure', 'byggde en inhägnad'], terrain: ['painted the ground', 'målade marken'], bulldoze: ['removed something', 'rev något'], feed: ['filled a trough', 'fyllde ett tråg'] };
const FEL = {
  natet: ['No contact with the server', 'Ingen kontakt med servern'], okand: ['No player has that code', 'Ingen spelare har den koden'],
  kod: ['The code does not look right', 'Koden ser inte rätt ut'], full: ['Your friend list is full', 'Vänlistan är full'],
  sig: ['That is your own code', 'Det är din egen kod'], manga: ['Too many tries, wait a moment', 'För många försök, vänta en stund'],
  fulla: ['That player has too many requests', 'Den spelaren har för många förfrågningar'],
};
const felText = (f) => L(FEL[f] || ['Something went wrong', 'Något gick fel']);
const serialize = (s) => { const o = { ...s }; delete o._W; return o; };
const lookFor = (kod) => randomLook(hash(String(kod).split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) | 0, 3));

// en figur med namnskylt i världen (ritas i parkens pixlar, samma storlek som allt annat)
function figur(ctx, p, t, namn, col) {
  const anim = p.st === 'walk' ? 'walk' : 'idle';
  const im = person(p.look, p.dir || 0, anim, Math.floor(t * (anim === 'walk' ? 8 : 3)) % 4);
  if (im) ctx.drawImage(im, Math.round(p.x - 6), Math.round(p.y - 23));
  const w = tw(namn) + 6, x = Math.round(p.x - w / 2), y = Math.round(p.y - 37);
  ctx.fillStyle = '#2a1c1e'; ctx.fillRect(x, y, w, 11);
  ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, w - 2, 9);
  text(ctx, namn, x + 3, y + 2, { color: '#fff8ec' });
}
// gå mot ett mål längs en stig (rutor) – samma takt som gästerna
function walk(p, dt, v = 22) {
  const nxt = p.path?.[0];
  if (!nxt) { p.st = 'idle'; return; }
  const tx = (nxt[0] + 0.5) * TS, ty = (nxt[1] + 0.5) * TS + 4, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 1) { p.path.shift(); return; }
  p.st = 'walk';
  p.x += dx / d * Math.min(d, v * dt); p.y += dy / d * Math.min(d, v * dt);
  p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : (dy > 0 ? 0 : 1);
}
// glid mot målet (läget som värden skickar)
const glide = (o, k) => { if (o.gx == null) return; o.x += (o.gx - o.x) * k; o.y += (o.gy - o.y) * k; };

export function startSamspel(G) {
  const V = makeVanner({ server: SERVER, key: 'dinozoo.van', lang: () => LANG });
  G.V = V;
  V.narvaro(() => (G.sceneName === 'game' && G.s ? { stalle: 'Dino Park', steg: G.s.lvl, dag: G.s.day || 1 } : null));

  // ====================== VÄRDEN ======================
  const host = { conn: null, vis: new Map(), ver: -1, sig: '', lastInit: 0, retry: 0 };
  function hostOpen() {
    const me = V.me();
    if (!me || host.conn || G.sceneName !== 'game' || document.hidden || Date.now() < host.retry) return;
    host.conn = V.rum(me.kod, {
      msg: hostMsg,
      stangd: () => { host.conn = null; host.vis.clear(); host.retry = Date.now() + 20000; },
    });
  }
  function hostClose() { if (host.conn) { host.conn.send({ t: 'stangt' }); host.conn.close(); host.conn = null; host.vis.clear(); } }
  function sendInit() { if (!host.conn) return; host.lastInit = Date.now(); host.ver = Wof(G.s).ver; host.sig = sigOf(G.s); host.conn.send({ t: 'init', save: serialize(G.s), namn: V.me()?.namn }); }
  const sigOf = (s) => `${s.objs.length}|${s.encs.length}|${s.dinos.filter((d) => d.enc).map((d) => d.id + ':' + d.enc + ':' + (d.grow >= 1 ? 1 : 0)).join(',')}`;
  function hostMsg(m) {
    if (m.t === 'in') {
      if (m.roll === 'vard') return;
      host.vis.set(m.kod, { namn: m.namn, roll: m.roll, look: lookFor(m.kod), x: 0, y: 0, dir: 0, st: 'idle' });
      sendInit();
      G.toast?.(L(['{0} came to visit your park!', '{0} kom på besök i din park!'], m.namn)); play('jubel');
      G.st8?.('fick_besok', { roll: m.roll });
    } else if (m.t === 'ut') {
      if (host.vis.delete(m.kod)) G.toast?.(L(['{0} went home.', '{0} gick hem.'], m.namn));
    } else if (m.t === 'pos') {
      const v = host.vis.get(m.fran); if (v) { v.gx = m.x; v.gy = m.y; v.dir = m.dir; v.st = m.st; if (!v.x) { v.x = m.x; v.y = m.y; } }
    } else if (m.t === 'act') {
      const v = host.vis.get(m.fran);
      if (!v || m.roll !== 'van' || !VAN_ACT.has(m.a) || !Array.isArray(m.args)) return;
      const r = G.sim.act(m.a, ...m.args.slice(0, 8));
      if (r?.ok) { if (m.a !== 'path' && m.a !== 'terrain') G.toast?.(`${v.namn} ${L(BUILT[m.a])}`); }
      else host.conn?.send({ t: 'nej', till: m.fran, why: r?.why || null });
    }
  }
  // läget till besökarna, 5 ggr/s (bara när någon är där)
  setInterval(() => {
    if (G.sceneName === 'game') hostOpen(); else if (host.conn && G.sceneName !== 'game') hostClose();
    if (!host.conn || !host.vis.size || !G.s) return;
    const s = G.s, sim = G.sim;
    if ((Wof(s).ver !== host.ver || sigOf(s) !== host.sig) && Date.now() - host.lastInit > 1200) { sendInit(); return; }
    const r = (n) => Math.round(n);
    host.conn.send({
      t: 's',
      g: sim.guests.filter((g) => g.st !== 'hide').map((g) => [g.id, r(g.x), r(g.y), g.dir | 0, g.st === 'walk' ? 1 : g.st === 'sit' ? 2 : g.st === 'eat' ? 3 : 0, g.seed, g.bub?.e || 0]),
      d: s.dinos.filter((d) => d.enc).map((d) => [d.id, r(d.x), r(d.y), d.dir < 0 ? -1 : 1, d.st || 'idle', d.bub?.e || 0]),
      w: sim.walkers.map((w) => [w.role, r(w.x), r(w.y), w.dir | 0, w.st === 'walk' ? 1 : 0]),
      o: s.objs.filter((o) => o.k === 'trough' || o.k === 'nest' || o.k === 'bin').map((o) => [o.id, o.amt | 0, o.egg ? 1 : 0, o.fill | 0]),
      v: [...host.vis.entries()].map(([k, v]) => [k, v.namn, r(v.gx ?? v.x), r(v.gy ?? v.y), v.dir | 0, v.st === 'walk' ? 1 : 0]),
      c: s.cash,
    });
  }, 200);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hostClose(); });
  // besökarna ritas i värdens park
  G.extraSprites = () => {
    if (!host.vis.size) return [];
    return [...host.vis.values()].map((v) => {
      glide(v, 0.25);
      return { y: v.y, draw: (ctx) => figur(ctx, v, ui.t, v.namn, v.roll === 'van' ? '#4c8a36' : '#3d6cb8') };
    });
  };
  G.friendDot = () => (V.state.fragor || []).length > 0;

  // ====================== BESÖKAREN ======================
  function makeVisit({ save, kod, namn, roll, conn, demo }) {
    const s = fixSave(JSON.parse(JSON.stringify(save)));
    const sim = makeSim(s, { owns: () => false, L });
    invalidateGround();
    const g0 = s.objs.find((o) => o.k === 'gate');
    const me = { x: g0 ? (g0.x + 1.5) * TS : 400, y: g0 ? (g0.y + 1) * TS + 4 : 400, dir: 1, st: 'idle', path: [], look: lookFor(V.me()?.kod || 'jag') };
    const others = new Map();   // andra besökare (från värdens läge)
    const vis = { s, sim, kod, namn, roll, demo, me, t: 0 };
    let sendT = 0;
    if (!demo) {
      // byggen går till värden, som kör dem (svaret kommer som ny sparfil eller som «nej»)
      sim.act = (a, ...args) => { if (roll !== 'van' || !VAN_ACT.has(a)) return { ok: false }; conn.send({ t: 'act', a, args }); return { ok: true, e: { gate: true } }; };
    }
    vis.update = (dt) => {
      vis.t += dt;
      if (demo) sim.update(dt);
      else {
        for (const g of sim.guests) glide(g, Math.min(1, dt * 8));
        for (const d of s.dinos) glide(d, Math.min(1, dt * 8));
        for (const w of sim.walkers) glide(w, Math.min(1, dt * 8));
        for (const o of others.values()) glide(o, Math.min(1, dt * 8));
      }
      walk(me, dt);
      sendT -= dt;
      if (!demo && sendT <= 0) { sendT = 0.2; conn.send({ t: 'pos', x: Math.round(me.x), y: Math.round(me.y), dir: me.dir, st: me.st }); }
    };
    vis.tap = (wx, wy, tx, ty) => {
      if (!inMap(tx, ty)) return;
      const W = Wof(s);
      if (!isWalk(s, W, tx, ty)) { G.toast?.(L(['Tap a path to walk there.', 'Tryck på en väg för att gå dit.'])); return; }
      const p = findPath(s, Math.floor(me.x / TS), Math.floor(me.y / TS), (x, y) => x === tx && y === ty);
      if (p) me.path = p; else { me.x = (tx + 0.5) * TS; me.y = (ty + 0.5) * TS + 4; me.path = []; }
    };
    vis.sprites = () => {
      const list = [{ y: me.y, draw: (ctx) => figur(ctx, me, vis.t, V.me()?.namn || L(['You', 'Du']), '#c98e52') }];
      for (const o of others.values()) list.push({ y: o.y, draw: (ctx) => figur(ctx, o, vis.t, o.namn, '#3d6cb8') });
      return list;
    };
    vis.hud = (c, L0, R0, mode) => {
      const w = Math.min(300, R0 - L0 - 60);
      nine(c, 'panel_dark', L0, 3, w, 22);
      icon(c, 'visit', L0 + 4, 6);
      text(c, fit(L(['Visiting {0}', 'Hos {0}'], namn), w - 30), L0 + 22, 10, { color: '#fff8ec', big: true });
      text(c, roll === 'van' ? L(['Friends can build here. Tap a path to walk.', 'Vänner får bygga här. Tryck på en väg för att gå.']) : L(['You are a guest. Tap a path to walk around.', 'Du är gäst. Tryck på en väg för att gå runt.']), L0 + 2, 29, { color: '#fff8ec', shadow: '#2a1c1e' });
      iconButton(c, R0 - 24, 3, 24, 'back', () => leave(), { name: 'visit_leave', color: 'red' });
      if (roll === 'van') iconButton(c, R0 - 51, 3, 24, 'build', () => G.game.setMode(mode === 'build' ? 'play' : 'build'), { active: mode === 'build', color: mode === 'build' ? 'green' : 'yellow', name: 'visit_build' });
    };
    vis.msg = (m) => {
      if (m.t === 'init' && m.save) {
        const keep = { x: me.x, y: me.y };
        for (const k of Object.keys(s)) delete s[k];
        Object.assign(s, fixSave(m.save)); s._W = null; rebuild(s); invalidateGround();
        Object.assign(me, keep);
      } else if (m.t === 's') applySnap(m);
      else if (m.t === 'nej' && m.till === V.me()?.kod) { if (m.why) G.toast?.(L(m.why)); play('fel'); }
      else if (m.t === 'stangt') leave(L(['{0} closed the park.', '{0} stängde parken.'], namn));
    };
    function applySnap(m) {
      // gästerna
      const gs = new Map(sim.guests.map((g) => [g.id, g]));
      const nu = [];
      for (const [id, x, y, dir, st, seed, bub] of m.g || []) {
        let g = gs.get(id);
        if (!g) g = { id, seed, x, y };
        Object.assign(g, { gx: x, gy: y, dir, st: ['idle', 'walk', 'sit', 'eat'][st] || 'idle', bub: bub ? { e: bub } : null });
        nu.push(g);
      }
      sim.guests.length = 0; sim.guests.push(...nu);
      // dinosaurierna (nya kommer med nästa sparfil)
      const ds = new Map(s.dinos.map((d) => [d.id, d]));
      for (const [id, x, y, dir, st, bub] of m.d || []) { const d = ds.get(id); if (d) Object.assign(d, { gx: x, gy: y, dir, st, bub: bub ? { e: bub } : null }); }
      // personalen
      const ws = m.w || [];
      while (sim.walkers.length > ws.length) sim.walkers.pop();
      ws.forEach(([role, x, y, dir, st], i) => { let w = sim.walkers[i]; if (!w || w.role !== role) { w = { id: 9000 + i, role, x, y }; sim.walkers[i] = w; } Object.assign(w, { gx: x, gy: y, dir, st: st ? 'walk' : 'idle' }); });
      // tråg, bon och papperskorgar
      const os = new Map(s.objs.map((o) => [o.id, o]));
      for (const [id, amt, egg, fill] of m.o || []) { const o = os.get(id); if (o) { o.amt = amt; o.egg = egg ? (o.egg || { kind: 'mystery' }) : null; o.fill = fill; } }
      // de andra besökarna
      const mine = V.me()?.kod, seen = new Set();
      for (const [k, nm, x, y, dir, st] of m.v || []) {
        if (k === mine) continue;
        seen.add(k);
        let o = others.get(k); if (!o) { o = { namn: nm, look: lookFor(k), x, y }; others.set(k, o); }
        Object.assign(o, { gx: x, gy: y, dir, st: st ? 'walk' : 'idle' });
      }
      for (const k of [...others.keys()]) if (!seen.has(k)) others.delete(k);
      if (m.c != null) s.cash = m.c;
    }
    function leave(why) {
      if (vis.left) return;
      vis.left = true;
      conn?.close();
      invalidateGround();
      G.visiting = null;
      G.goto('game');
      if (why) G.toast?.(why);
    }
    vis.leave = leave;
    return vis;
  }

  // gå in hos någon
  let gar = null;
  G.visitPark = (o) => {
    if (gar) return;
    if (o.kod === DEMO_KOD) {
      const d = G.makeDemoPark();
      G.st8?.('demo_besok');
      enter(makeVisit({ save: d.s, kod: o.kod, namn: o.namn, roll: 'van', demo: true }));
      return;
    }
    gar = { kod: o.kod, t: Date.now() };
    let vis = null, hej = null;
    const conn = V.rum(o.kod, {
      msg: (m) => {
        if (vis) { vis.msg(m); return; }
        if (m.t === 'hej') hej = m;
        if (m.t === 'init' && gar) {
          const jag = (hej?.alla || []).find((a) => a.kod === V.me()?.kod);
          gar = null;
          vis = makeVisit({ save: m.save, kod: o.kod, namn: o.namn, roll: jag?.roll === 'van' ? 'van' : 'gast', conn });
          G.st8?.('besok', { roll: vis.roll });
          enter(vis);
        }
      },
      stangd: (why) => {
        if (vis) { vis.leave(L(['The connection to {0} was lost.', 'Kontakten med {0} bröts.'], o.namn)); return; }
        if (gar) { gar = null; say(why === 'nekad' ? L(['You need to be friends to go in', 'Ni måste vara vänner för att gå in']) : L(['That park is closed right now', 'Parken är stängd just nu'])); }
      },
    });
    if (!conn) { gar = null; say(felText('natet')); return; }
    setTimeout(() => { if (gar && gar.kod === o.kod) { gar = null; conn.close(); say(L(['The park does not answer', 'Parken svarar inte'])); } }, 9000);
  };
  function enter(vis) {
    G.menus.closeAll();
    G.visiting = vis;
    G.goto('visit');
  }

  // ====================== VÄNSKÄRMEN ======================
  let namn = genNamn(), busy = false, msg = '', msgT = 0, meny = null;
  const skickade = new Set();
  function say(m) { msg = m; msgT = 4.5; }
  const ok = (j, m) => { if (j.ok) { say(m); play('star'); } else say(felText(j.fel)); };
  let refreshed = 0;
  G.drawFriends = (c, box) => {
    if (Date.now() - refreshed > 8000 && V.me()) { refreshed = Date.now(); V.nu(); }
    const r = box(c, 440, 214, L(['Play together', 'Spela ihop']));
    msgT -= 1 / 60;
    const me = V.me();
    if (!me) {
      para(c, L(['Build together with a friend in each other\'s parks, or walk around any open park as a guest.', 'Bygg tillsammans med en kompis i varandras parker, eller gå runt i en öppen park som gäst.']), r.x + 10, r.y + 6, r.w - 20, { align: 'center' });
      text(c, L(['Your park keeper name', 'Ditt parkvaktarnamn']), r.x + r.w / 2, r.y + 40, { align: 'center', color: C.ink2 });
      slot(c, r.x + r.w / 2 - 80, r.y + 52, 160, 22);
      text(c, namn, r.x + r.w / 2, r.y + 58, { align: 'center', big: true });
      iconButton(c, r.x + r.w / 2 + 84, r.y + 51, 24, 'more', () => { namn = genNamn(); }, { name: 'fr_dice' });
      button(c, r.x + r.w / 2 - 60, r.y + 86, 120, 26, busy ? L(['One moment…', 'Ett ögonblick …']) : L(['Get started', 'Kom igång']), () => {
        if (busy) return; busy = true;
        V.registrera(namn).then((kod) => { busy = false; if (!kod) { say(felText(V.fel)); return; } G.st8?.('van_kod'); V.nu(); });
      }, { color: 'green', big: true, disabled: busy, name: 'fr_start' });
      para(c, L(['No account and no e-mail. Friends find you with your friend code.', 'Inget konto och ingen e-post. Vänner hittar dig med din vänkod.']), r.x + 10, r.y + 122, r.w - 20, { align: 'center', color: C.ink2 });
    } else {
      text(c, L(['Your friend code', 'Din vänkod']), r.x, r.y + 1, { color: C.ink2 });
      text(c, visaKod(me.kod), r.x, r.y + 11, { big: true, color: C.wood2 });
      button(c, r.x + 96, r.y + 2, 84, 20, L(['Enter code', 'Ange kod']), () => {
        let k = null; try { k = window.prompt(L(['Your friend\'s code (8 letters)', 'Din väns kod (8 tecken)'])); } catch { /* ok */ }
        if (!k) return;
        V.lagg(k).then((j) => { if (j.ok) { say(L(['You are friends now: {0}', 'Ni är vänner nu: {0}'], j.van?.namn || '')); play('star'); G.st8?.('van_lagg'); G.pushTill?.(); } else say(felText(j.fel)); });
      }, { color: 'blue', name: 'fr_code' });
      button(c, r.x + 184, r.y + 2, 100, 20, V.state.dold ? L(['Friends only', 'Bara vänner']) : L(['Visible to all', 'Syns för alla']), () => V.dold(!V.state.dold).then((j) => { if (!j.ok) say(felText(j.fel)); }), { color: 'yellow' });
      // vänster: öppna parker just nu
      const Lw = Math.floor(r.w * 0.6) - 6, y0 = r.y + 30;
      text(c, L(['Open parks right now', 'Öppna parker just nu']), r.x, y0, { big: true });
      const oppna = V.state.oppna || [];
      if (!oppna.length) para(c, L(['No open parks right now. Your park is open while you play, so friends can come in.', 'Inga öppna parker just nu. Din park är öppen medan du spelar, så att vänner kan komma in.']), r.x, y0 + 16, Lw, { color: C.ink2 });
      oppna.slice(0, 6).forEach((o, i) => {
        const y = y0 + 14 + i * 24;
        slot(c, r.x, y, Lw, 22);
        icon(c, 'visit', r.x + 3, y + 3);
        text(c, fit(o.namn, Lw - 150), r.x + 21, y + 3);
        text(c, L(['Level {0}', 'Nivå {0}'], o.steg || 1), r.x + 21, y + 12, { color: C.ink2 });
        if (o.kod !== DEMO_KOD) ui.hit(r.x, y, Lw - 130, 22, () => { meny = { p: o }; });
        const busyHere = gar?.kod === o.kod;
        if (o.van || o.kod === DEMO_KOD) button(c, r.x + Lw - 66, y + 2, 64, 18, busyHere ? '…' : L(['Visit', 'Besök']), () => G.visitPark(o), { color: 'green', name: 'fr_visit_' + i });
        else {
          button(c, r.x + Lw - 130, y + 2, 62, 18, busyHere ? '…' : L(['Peek in', 'Titta in']), () => G.visitPark(o), { color: 'blue', name: 'fr_peek_' + i });
          if (skickade.has(o.kod)) text(c, L(['Sent', 'Skickad']), r.x + Lw - 4, y + 7, { align: 'right', color: C.ink2 });
          else button(c, r.x + Lw - 64, y + 2, 62, 18, L(['Add friend', 'Bli vän']), () => {
            skickade.add(o.kod);
            V.fraga(o.kod).then((j) => { if (!j.ok) { skickade.delete(o.kod); say(felText(j.fel)); return; } G.st8?.('van_fraga'); say(j.vanner ? L(['You are friends now: {0}', 'Ni är vänner nu: {0}'], o.namn) : L(['Request sent to {0}', 'Förfrågan skickad till {0}'], o.namn)); if (j.vanner) G.pushTill?.(); });
          }, { color: 'yellow' });
        }
      });
      // höger: förfrågningar och vänner
      const Rx = r.x + Lw + 12, Rw = r.w - Lw - 12;
      let y = y0;
      const fragor = V.state.fragor || [];
      if (fragor.length) {
        text(c, L(['Wants to be your friend', 'Vill bli din vän']), Rx, y, { color: C.wood2 }); y += 11;
        for (const f of fragor.slice(0, 3)) {
          text(c, fit(f.namn, Rw - 46), Rx, y + 4);
          iconButton(c, Rx + Rw - 42, y, 20, 'check', () => V.fraga(f.kod).then((j) => { ok(j, L(['You are friends now: {0}', 'Ni är vänner nu: {0}'], f.namn)); if (j.ok) G.pushTill?.(); }), { color: 'green' });
          iconButton(c, Rx + Rw - 20, y, 20, 'close', () => V.neka(f.kod), { color: 'red' });
          y += 22;
        }
        y += 2;
      }
      text(c, L(['Friends', 'Vänner']), Rx, y, { big: true }); y += 15;
      const vanner = [...(V.state.vanner || [])].sort((a, b) => (b.inne ? 1 : 0) - (a.inne ? 1 : 0));
      if (!vanner.length) para(c, L(['Give your code to a friend, or tap Add friend on an open park.', 'Ge din kod till en kompis, eller tryck Bli vän på en öppen park.']), Rx, y, Rw, { color: C.ink2 });
      for (const v of vanner.slice(0, 5)) {
        c.fillStyle = C.dark; c.fillRect(Rx, y + 2, 6, 6); c.fillStyle = v.inne ? '#86c04a' : '#8a8278'; c.fillRect(Rx + 1, y + 3, 4, 4);
        text(c, fit(v.namn, v.oppet ? Rw - 64 : Rw - 12), Rx + 10, y + 1, { color: v.inne ? C.ink : C.ink2 });
        if (v.kod !== DEMO_KOD) ui.hit(Rx, y - 1, v.oppet ? Rw - 54 : Rw, 12, () => { meny = { p: { ...v, van: true } }; });
        if (v.oppet) button(c, Rx + Rw - 50, y - 3, 50, 16, L(['Visit', 'Besök']), () => G.visitPark({ ...v, van: true }), { color: 'green' });
        y += 18;
      }
      if ((V.state.blockerade || []).length) button(c, Rx, Math.min(y + 2, r.y + r.h - 34), 96, 14, L(['Blocked ({0})', 'Blockerade ({0})'], V.state.blockerade.length), () => { meny = { lista: true }; }, { color: 'yellow', big: false });
      // kontakt (Apple 1.2)
      text(c, L(['Contact', 'Kontakt']) + ': hello@8bitcat.io', r.x + r.w, r.y + r.h - 9, { align: 'right', color: C.ink2 });
      ui.hit(r.x + r.w - 150, r.y + r.h - 12, 150, 12, () => G.openUrl('mailto:hello@8bitcat.io?subject=Dino%20Zoo%20Tycoon'));
    }
    if (msgT > 0 && msg) {
      const w = Math.min(r.w, tw(msg) + 16);
      nine(c, 'tooltip', r.x + ((r.w - w) >> 1), r.y + r.h - 30, w, 15);
      text(c, msg, r.x + (r.w >> 1), r.y + r.h - 26, { align: 'center' });
    }
    if (meny) drawMeny(c);
  };
  function drawMeny(c) {
    c.fillStyle = C.shade; c.fillRect(0, 0, ui.W, ui.H); ui.block(0, 0, ui.W, ui.H, () => { meny = null; });
    const w = 200, h = meny.lista ? 40 + Math.max(1, Math.min(5, V.state.blockerade.length)) * 18 : 108, x = (ui.W - w) >> 1, y = (ui.H - h) >> 1;
    nine(c, 'panel', x, y, w, h); ui.block(x, y, w, h);
    iconButton(c, x + w - 22, y + 4, 18, 'close', () => { meny = null; }, { color: 'red' });
    if (meny.lista) {
      text(c, L(['Blocked', 'Blockerade']), x + 10, y + 9, { big: true });
      V.state.blockerade.slice(0, 5).forEach((b, i) => {
        text(c, fit(b.namn, 100), x + 10, y + 31 + i * 18);
        button(c, x + w - 86, y + 27 + i * 18, 76, 16, L(['Unblock', 'Avblockera']), () => V.avblockera(b.kod).then((j) => { ok(j, L(['{0} is not blocked any more', '{0} är inte blockerad längre'], b.namn)); if (!V.state.blockerade.length) meny = null; }), { color: 'yellow', big: false });
      });
      return;
    }
    const p = meny.p;
    text(c, fit(p.namn, w - 40), x + 10, y + 9, { big: true });
    let by = y + 30;
    const act = (f) => () => { meny = null; f(); };
    if (p.van) { button(c, x + 10, by, w - 20, 20, L(['Remove friend', 'Ta bort som vän']), act(() => V.ta(p.kod).then((j) => ok(j, L(['{0} is not your friend any more', '{0} är inte din vän längre'], p.namn)))), { color: 'yellow' }); by += 24; }
    button(c, x + 10, by, w - 20, 20, L(['Block', 'Blockera']), act(() => V.blockera(p.kod).then((j) => ok(j, L(['{0} is blocked', '{0} är blockerad'], p.namn)))), { color: 'yellow' }); by += 24;
    button(c, x + 10, by, w - 20, 20, L(['Report and block', 'Anmäl och blockera']), act(() => { G.st8?.('anmal'); V.anmal(p.kod, 'anmäld i spelet').then((j) => ok(j, L(['Thank you! {0} is reported and blocked', 'Tack! {0} är anmäld och blockerad'], p.namn))); }), { color: 'red' });
  }
  return V;
}
