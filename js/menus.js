// Rutorna ovanpå spelet: kläckeriet och kläckningen, inhägnaden, dinosaurien, forskningen, Dinoboken, butiken,
// dagens belöning, parken, personalen, progressionen, inställningarna, paus, Fler spel och de små belöningsrutorna.
// Alla ritas i spelets eget formspråk (gui.js + art/ui.js). M.show(namn, arg) öppnar, M.hide() stänger.
import { ui, C, text, tw, fit, wrap, para, button, iconButton, icon, nine, bar, stars, panel, slot, img, emote, happyColor } from './gui.js';
import { L, num, lower, LANG, LANGS, langName, setLang } from './i18n.js';
import { SPECIES, SPECIES_IDS, RARITY, RARITIES, FOODS, FOOD_IDS, BIOMES, TERRAIN, BUILD, FENCES, STAFF, RESEARCH, GOALS, MUTATIONS, MUT_IDS, EGG_SHOP, WINTER_RAPTOR, EMBER_CHANCE, BOK_BARNSTEN, DAILY, xpFor, MAX_LEVEL, unlocksAt } from './data.js';
import { vinterNu } from './vinter.js';
import { eventNu } from './eld.js';
import { fenceUpgradeCost } from './world.js';
import { dinoIcon, dinoIconGold, eggCanvas, eggBig, dinoFrame, DINO_META, shellBits } from './art/dinos.js';
import { logo } from './art/ui.js';
import { play, setMuted, isMuted, setMusicOff, isMusicOff, setMiljoOff, isMiljoOff, hasMiljo, music } from './sound.js';
import { PRODUCTS, ORDER, owns } from './kop.js';
import { gcFinns, visaTopplistor } from './gamecenter.js';
import { buy, restore, amberIPengar, priceText, canBuy, finns } from './shop.js';
import { preview, giftReady, claim, streakNow, gv } from './gavor.js';
import { askOnce, declineAsk, setNotis, notisOn } from './notify.js';
import { KIOSK_MAX, kioskSteg, hatchNowCost, offlineCapH, encDinos, incubCount, isAdult, knows, wrongKnown, dinoAppeal, breedPair, nestMut } from './sim.js';
import { APP_STORE_ID, VERSION } from './config.js';
import { parkFoto, delaFoto } from './foto.js';
import { SITES, SITE_IDS, digLeft, digReady, hemNuCost } from './utgravning.js';
import { quests, questDef, questProg, questDone, QUEST_AMBER, QUEST_BONUS, vip, vipKvar, VIP_AMBER } from './uppdrag.js';

const sexIcon = (d) => (d.sex === 'm' ? 'male' : 'female');
const rarCol = (sp) => RARITY[SPECIES[sp].rar].col;
const spName = (sp) => L(SPECIES[sp].n);

export function makeMenus(G) {
  const M = { open: null, arg: null, stack: [], t: 0 };
  const sim = () => G.sim, S = () => G.s;
  // rutor där parken får fortsätta leva bakom
  const LIVE = new Set(['dig', 'enc', 'dino', 'hatchery', 'obj', 'guest', 'park', 'staff', 'research', 'progress', 'book']);
  M.lets = () => LIVE.has(M.open);
  M.is = (n) => M.open === n;
  M.show = (name, arg = null) => {
    // butiken: varifrån den öppnades (park, hatchery_eggs, book_eggs, pause …) – till köpstatistiken
    if (name === 'shop' && M.open !== 'shop') { try { window.stats8?.butik((M.open || (G.sceneName === 'game' ? 'park' : G.sceneName || 'start')) + (arg ? '_' + arg : '')); } catch { /* ingen statistik */ } }
    if (M.open && M.open !== name) M.stack.push([M.open, M.arg]);
    M.open = name; M.arg = arg; M.t = 0; ui.resetScroll(name);
    play('open');
    G.guideEvent?.('open:' + name);
  };
  M.hide = () => { const prev = M.stack.pop(); if (prev && prev[0] !== M.open) { M.open = prev[0]; M.arg = prev[1]; } else { M.open = null; M.arg = null; M.stack = []; } G.guideEvent?.('close'); };
  M.closeAll = () => { M.open = null; M.arg = null; M.stack = []; };
  const close = () => M.hide();

  // ---------- en standardruta mitt på skärmen ----------
  function box(c, w, h, title, onClose = close) {
    w = Math.min(w, ui.W - 16 - ui.safeL - ui.safeR); h = Math.min(h, ui.H - 18);
    const x = ((ui.W - w) >> 1), y = ((ui.H - h) >> 1) + 4;
    return panel(c, x, y, w, h, title, onClose);
  }
  function dim(c) { c.fillStyle = C.shade; c.fillRect(0, 0, ui.W, ui.H); ui.block(0, 0, ui.W, ui.H, () => {}); }

  M.draw = (c) => {
    if (!M.open) return;
    M.t += 1 / 60;
    const f = DRAW[M.open];
    if (!f) { M.closeAll(); return; }
    if (M.open !== 'hatch') dim(c);
    // rutan studsar in (rapportens del 20): 7, 3, −1, 0 hela bildpunkter på 0,15 s. Bara när den öppnas, inte när man går tillbaka.
    const off = M.open === 'hatch' || M.t >= 0.15 ? 0 : [7, 3, -1, 0][Math.min(3, Math.floor(M.t / 0.0375))];
    if (off) { c.save(); c.translate(0, off); f(c, M.arg); c.restore(); } else f(c, M.arg);
  };

  // ---------- belöningar ----------
  G.reward = (r, title, sub, go) => M.show('reward', { r, title, sub, go });
  const rewardLines = (r) => [r.cash ? ['coin', '+' + num(r.cash)] : null, r.amber ? ['amber', '+' + num(r.amber)] : null, r.rp ? ['research', '+' + num(r.rp)] : null, r.egg ? ['egg', eggName(r.egg) + (r.eggN > 1 ? ' ×' + r.eggN : '')] : null, ...(r.research || []).map((id) => ['research', L(RESEARCH.find((q) => q.id === id)?.n || ['', ''])]), ...Object.entries(r.gratis || {}).map(([k, n]) => [BUILD[k]?.icon || 'build', L(['{0} free', '{0} gratis'], L(BUILD[k]?.n || ['', ''])) + (n > 1 ? ' ×' + n : '')])].filter(Boolean);
  const eggName = (k) => (EGG_SHOP[k] ? L(EGG_SHOP[k].n) : SPECIES[k] ? L(['{0} egg', '{0}-ägg'], spName(k)) : L(['Egg', 'Ägg']));

  const DRAW = {};
  const DUBBLA_BORTA = 5;   // bärnsten för att dubbla det parken tjänade medan spelaren var borta (r2p4; 10 före balansrundan, då summan var större)
  // färg mot gräddvitt (0–1), och en kontur av en bild: siluetten i en färg, en bildpunkt större åt alla håll
  const lighten = (hex, k) => { const n = parseInt(hex.slice(1), 16), m = [n >> 16, (n >> 8) & 255, n & 255], w = [255, 248, 236]; return '#' + m.map((v, i) => Math.round(v + (w[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const silCache = new WeakMap();
  function silhouette(im, col) {
    let byCol = silCache.get(im); if (!byCol) silCache.set(im, (byCol = {}));
    if (byCol[col]) return byCol[col];
    const one = document.createElement('canvas'); one.width = im.width; one.height = im.height;
    const o = one.getContext('2d'); o.drawImage(im, 0, 0); o.globalCompositeOperation = 'source-in'; o.fillStyle = col; o.fillRect(0, 0, im.width, im.height);
    const cv = document.createElement('canvas'); cv.width = im.width + 2; cv.height = im.height + 2;
    const q = cv.getContext('2d'); for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) q.drawImage(one, dx, dy);
    return (byCol[col] = cv);
  }

  // ========== KLÄCKERIET ==========
  DRAW.hatchery = (c) => {
    const s = S(), n = incubCount(s, owns);
    while (s.incub.length < n) s.incub.push(null);
    const r = box(c, 420, 214, L(['Hatchery', 'Kläckeri']));
    // kläckarna
    const iw = 74;
    for (let i = 0; i < Math.max(n, 2) && i < 5; i++) {
      const x = r.x + i * (iw + 4), y = r.y;
      slot(c, x, y, iw, 86);
      if (i >= n) { icon(c, 'lock', x + iw / 2 - 8, y + 24); text(c, L(['Research or', 'Forska eller']), x + iw / 2, y + 48, { align: 'center', color: C.ink2 }); text(c, L(['buy more', 'köp fler']), x + iw / 2, y + 57, { align: 'center', color: C.ink2 }); ui.hit(x, y, iw, 86, () => G.openShop('klackare')); continue; }
      const it = s.incub[i];
      if (!it) { text(c, L(['Empty', 'Tom']), x + iw / 2, y + 30, { align: 'center', color: C.ink2 }); text(c, L(['Pick an egg', 'Välj ett ägg']), x + iw / 2, y + 42, { align: 'center', color: C.ink2 }); text(c, L(['below', 'nedanför']), x + iw / 2, y + 51, { align: 'center', color: C.ink2 }); continue; }
      const left = it.t0 + it.dur - Date.now(), done = left <= 0;
      const wob = done ? Math.round(Math.sin(M.t * 18) * 1.5) : 0;
      img(c, eggCanvas(it.egg.kind, { crack: done ? 2 : 0, mut: !!it.egg.mut }), x + iw / 2 - 8 + wob, y + 6);
      if (done) {
        button(c, x + 4, y + 56, iw - 8, 24, L(['Hatch!', 'Kläck!']), () => doHatch(i), { color: 'green', name: 'hatch_' + i });
      } else {
        bar(c, x + 6, y + 32, iw - 12, 1 - left / it.dur, C.gold, 6);
        text(c, timeLeft(left), x + iw / 2, y + 41, { align: 'center' });
        // den blå knappen kläcker direkt mot bärnsten (rapport 2, r2u4: den förklarades inte)
        text(c, fit(L(['Hatch now:', 'Kläck nu:']), iw - 6), x + iw / 2, y + 49, { align: 'center', color: C.ink2 });
        const cost = hatchNowCost(s, left);
        button(c, x + 4, y + 57, iw - 8, 27, cost ? String(cost) : L(['Free', 'Gratis']), () => { const q = sim().act('speedUp', i); if (!q.ok && q.amber) G.openShop('amber2'); }, { icon: 'amber', color: 'blue', sub: amberIPengar(cost), name: 'hatch_now_' + i });
      }
    }
    // äggen i lager
    const y2 = r.y + 92;
    text(c, L(['Your eggs', 'Dina ägg']), r.x, y2, { big: true });
    const eggs = s.eggs;
    if (!eggs.length) text(c, L(['No eggs. Get eggs from nests, research or the egg shop.', 'Inga ägg. Ägg kommer från bon, forskning och äggbutiken.']), r.x, y2 + 16, { color: C.ink2 });
    eggs.slice(0, 9).forEach((e, i) => {
      const x = r.x + i * 26, y = y2 + 12;
      slot(c, x, y, 24, 30);
      img(c, eggCanvas(e.kind, { mut: !!e.mut }), x + 4, y + 4);
      ui.named.set('egg_' + i, { x, y, w: 24, h: 30 });
      ui.hit(x, y, 24, 30, () => { const q = sim().act('incubate', e.id); if (q.ok) G.guideEvent?.('incubate'); });
    });
    if (eggs.length > 9) text(c, '+' + (eggs.length - 9), r.x + 9 * 26 + 2, y2 + 24);
    button(c, r.x + r.w - 96, y2 - 4, 96, 18, L(['Egg shop', 'Äggbutik']), () => M.show('shop', 'eggs'), { icon: 'egg', color: 'blue' });
    // rapportens del 36: alla kläckare är upptagna och ägg väntar → Extra kläckare, köp direkt
    // inte under guiden (rapport 2, r2u4): spelaren har spelat i 20 sekunder och vet inte vad en kläckare är
    if (eggs.length && s.incub.slice(0, n).every(Boolean) && !owns('klackare') && !owns('allt') && G.guide?.isDone?.() !== false) {
      const lb = L(['+1 incubator', '+1 kläckare']) + ' · ' + priceText('klackare'), bw = tw(lb) + 30;
      button(c, r.x + r.w - 100 - bw, y2 - 4, bw, 18, lb, () => { G.st8('erbjudande_klackare_tryck'); buy('klackare', 'klackeri'); }, { icon: 'hatchery', color: 'green', name: 'kop_klackare' });
      if (!M.klackVisad) { M.klackVisad = 1; G.st8('erbjudande_klackare'); }
    }
    // dinosaurier som väntar på en inhägnad
    const waiting = s.dinos.filter((d) => !d.enc);
    const y3 = y2 + 48;
    text(c, L(['Waiting for a home', 'Väntar på ett hem']) + (waiting.length ? ` (${waiting.length})` : ''), r.x, y3, { big: true });
    if (!waiting.length) text(c, L(['Hatched dinosaurs wait here until you place them.', 'Kläckta dinosaurier väntar här tills du placerar dem.']), r.x, y3 + 15, { color: C.ink2 });
    waiting.slice(0, 12).forEach((d, i) => {
      const x = r.x + i * 30, y = y3 + 11;
      slot(c, x, y, 28, 28);
      img(c, dinoIcon(d.sp, d.mut), x + 2, y + 2);
      icon(c, sexIcon(d), x + 16, y + 16);
      ui.named.set('wait_' + i, { x, y, w: 28, h: 28 });
      ui.hit(x, y, 28, 28, () => M.show('placeDino', d.id));
    });
  };
  const timeLeft = (ms) => { const s = Math.ceil(ms / 1000); return s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m` : s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`; };
  function doHatch(i) {
    const q = sim().act('hatch', i);
    if (q.ok) { M.show('hatch', { res: q.res, t: 0, taps: 0, egg: q.res.egg }); }
  }

  // ========== KLÄCKNINGEN (det stora ögonblicket) ==========
  DRAW.hatch = (c, a) => {
    const res = a.res;
    a.t += 1 / 60;
    // Hela kläckscenen ritas i dubbel skala (text också), så att skärmen har EN pixelstorlek och ungen syns ordentligt.
    const Z = 2, W2 = ui.W >> 1, H2 = ui.H >> 1;
    // nederkanten ovanför hemlinjen (rapport 2, r2u7: «Ge den ett hem» låg där ett svep stänger appen)
    const B2 = (ui.H - (ui.safeB || 0)) >> 1;
    c.fillStyle = '#1a1214'; c.fillRect(0, 0, ui.W, ui.H);
    ui.block(0, 0, ui.W, ui.H, () => tap());
    c.save(); c.scale(Z, Z);
    const cx = W2 >> 1, cy = (H2 >> 1) + 4;
    const rar = SPECIES[res.sp].rar, col = RARITY[rar].col;
    const opened = a.taps >= 3;
    if (opened) a.ot = (a.ot || 0) + 1 / 60;
    // legendarisk: skärmen skakar en halv sekund när ägget spricker (rapport 2, r2a7)
    const ordR = res.ok ? RARITY[rar].ord : 0;
    if (opened && ordR >= 4 && a.ot < 0.6) { const k = 1 - a.ot / 0.6; c.translate(Math.round(Math.sin(a.ot * 61) * 2 * k), Math.round(Math.cos(a.ot * 47) * k)); }
    if (opened && res.ok) {
      c.save(); c.translate(cx, cy);
      for (let k = 0; k < 14; k++) {
        c.rotate(Math.PI * 2 / 14 + (k === 0 ? a.ot * 0.25 : 0));
        c.fillStyle = k % 2 ? col : 'rgba(255,248,236,0.25)';
        c.globalAlpha = Math.min(0.5, a.ot);
        c.beginPath(); c.moveTo(0, 0); c.lineTo(-7, -W2); c.lineTo(7, -W2); c.closePath(); c.fill();
      }
      c.restore();
      // legendarisk: två extra breda guldstrålar som vrider sig åt andra hållet
      if (ordR >= 4) { c.save(); c.translate(cx, cy); c.rotate(-a.ot * 0.5); c.fillStyle = '#f6d050'; c.globalAlpha = Math.min(0.45, a.ot * 0.8); for (let k = 0; k < 2; k++) { c.rotate(Math.PI); c.beginPath(); c.moveTo(0, 0); c.lineTo(-14, -W2); c.lineTo(14, -W2); c.closePath(); c.fill(); } c.restore(); }
      c.globalAlpha = 1;
    }
    let btn = null;
    if (!opened) {
      const sh = a.taps * 0.8 + 0.4;
      const dx = Math.round(Math.sin(a.t * (14 + a.taps * 6)) * sh);
      const eg = eggBig(a.res.eggKind || res.sp, { crack: a.taps, mut: !!res.mut });
      if (eg) c.drawImage(eg, cx - (eg.width >> 1) + dx, cy - eg.height + 16);
      text(c, L(['Tap the egg!', 'Tryck på ägget!']), cx, B2 - 22, { big: true, align: 'center', color: C.cream });
      for (let k = 0; k < 3; k++) { c.fillStyle = k < a.taps ? C.gold : '#5a3a26'; c.fillRect(cx - 7 + k * 6, B2 - 7, 3, 3); }
    } else if (!res.ok) {
      // tomt ägg (rapportens del 22): skalet spricker i två halvor som glider isär och lägger sig, en dammpuff,
      // och två bärnstenar flyger upp mot räknaren
      const ot = a.ot, eg = eggBig(a.res.eggKind || res.sp, { crack: 3, mut: false });
      if (eg) {
        const hw = eg.width >> 1, ex = cx - hw, ey = cy - eg.height + 24, k = Math.min(1, ot / 0.35);
        const sep = Math.round(k * 12), drop = Math.round(k * k * 5), lean = ot > 0.35 ? 1 : 0;
        c.drawImage(eg, 0, 0, hw, eg.height, ex - sep, ey + drop + lean, hw, eg.height);
        c.drawImage(eg, hw, 0, eg.width - hw, eg.height, ex + hw + sep, ey + drop, eg.width - hw, eg.height);
        if (ot < 0.45) {
          const f = Math.min(2, Math.floor(ot / 0.15)), by = ey + eg.height + 2;
          for (let i = -2; i <= 2; i++) { const x = Math.round(cx + i * (6 + f * 3)), y = by - f * 2 - (i & 1), r = [2, 3, 2][f]; c.fillStyle = f === 2 ? '#a89070' : '#d8c09a'; c.fillRect(x - r, y - r, r * 2, r * 2); }
        }
        for (let j = 0; j < 2; j++) {
          const p = (ot - 0.4 - j * 0.12) / 0.7; if (p < 0 || p > 1) continue;
          const x = Math.round(cx + (8 - cx) * p + (j ? 6 : -6) * (1 - p)), y = Math.round(cy - 10 + (6 - (cy - 10)) * p - Math.sin(p * Math.PI) * 14);
          icon(c, 'amber', x - 8, y - 8);
        }
        if (ot > 1.1) text(c, '+2', 20, 10, { big: true, color: '#f6c070', shadow: C.dark });
      }
      if (ot > 0.3) {
        text(c, L(['The egg was empty…', 'Ägget var tomt …']), cx, 12, { big: true, align: 'center', color: C.cream });
        para(c, L(['No dino this time. You got research points and 2 amber.', 'Ingen dino den här gången. Du fick forskningspoäng och 2 bärnsten.']), cx - 100, 25, 200, { align: 'center', color: '#e0c890' });
      }
      btn = [cx - 30, B2 - 22, 60, 18, L(['OK', 'OK']), () => finish(), 'yellow', 'hatch_ok'];
    } else {
      const fr = dinoFrame(res.sp, { baby: true, anim: 'happy', frame: Math.floor(a.ot * 6) % 4, mut: res.mut });
      // ett ljust sken bakom ungen och en gräddvit kontur, så att också mörka mutationer (Skugga) syns mot den mörka
      // bakgrunden (rapport 2, r2a2). Samma pixelstorlek som resten av scenen.
      if (fr) {
        const fx = Math.round(cx - fr.width / 2), fy = cy + 10 - fr.height, gc = res.mut ? lighten(MUTATIONS[res.mut].col, 0.45) : '#fff8ec';
        const pul = 1 + Math.round(Math.abs(Math.sin(a.ot * 3)));
        // skenet i hela bildpunkter, rad för rad (ingen utjämning)
        const gy = Math.round(fy + fr.height / 2 + 1); c.fillStyle = gc;
        for (const [rr, al] of [[16 + pul, 0.2], [11 + pul, 0.28], [7, 0.38]]) { c.globalAlpha = al; for (let dy = -rr; dy <= rr; dy++) { const hw = Math.floor(Math.sqrt(rr * rr - dy * dy) * 1.25); c.fillRect(cx - hw, gy + dy, hw * 2 + 1, 1); } }
        c.globalAlpha = 1;
        c.drawImage(silhouette(fr, res.mut ? '#fff8ec' : '#2a1c1e'), fx - 1, fy - 1);
        c.drawImage(fr, fx, fy);
      }
      if (!a.bits) { a.bits = (shellBits(a.res.eggKind || res.sp) || []).map((b) => ({ b, x: cx, y: cy, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 40 })); }
      for (const p of a.bits) { p.x += p.vx / 60; p.y += p.vy / 60; p.vy += 110 / 60; if (p.y < H2) c.drawImage(p.b, Math.round(p.x), Math.round(p.y)); }
      const name = spName(res.sp) + (res.mut ? ' · ' + L(MUTATIONS[res.mut].n) : '');
      const nm = fit(name, W2 - 24, true);
      const w0 = Math.min(W2 - 8, Math.max(110, tw(nm, true) + 20));
      nine(c, 'band', cx - (w0 >> 1), 3, w0, 18);
      text(c, nm, cx, 8, { big: true, align: 'center', color: C.cream, shadow: C.dark });
      text(c, L(RARITY[rar].n).toUpperCase() + (res.mut ? ' ★ ' + L(['MUTANT', 'MUTANT']) : ''), cx, 25, { align: 'center', color: res.mut ? lighten(MUTATIONS[res.mut].col, 0.55) : col, shadow: C.dark });
      if (res.first) text(c, L(['New in the Dino Book!', 'Ny i Dinoboken!']), cx, 35, { align: 'center', color: C.gold, shadow: C.dark });
      icon(c, sexIcon(res.dino), cx + 14, cy - 6);
      btn = [cx - 46, B2 - 22, 92, 18, L(['Find it a home', 'Ge den ett hem']), () => finish(true), 'green', 'hatch_home'];
      a.conf ||= Array.from({ length: 30 }, () => ({ x: Math.random() * W2, y: -Math.random() * 50, v: 15 + Math.random() * 25, c: [C.gold, col, '#e8604c', '#86c04a', '#fff8ec'][(Math.random() * 5) | 0] }));
      for (const p of a.conf) { p.y += p.v / 60; c.fillStyle = p.c; c.fillRect(Math.round(p.x + Math.sin(p.y / 9) * 2), Math.round(p.y), 1, 1); }
      // sällsynt och uppåt (eller mutant): konfetti i artens färger som sprutar ut ur ägget (rapport 2, r2a7)
      if (ordR >= 2 || res.mut) {
        const sc = (SPECIES[res.sp].col || []).map((v) => '#' + v.toString(16).padStart(6, '0'));
        const pal = [...sc, C.gold, '#fff8ec', ...(res.mut ? [lighten(MUTATIONS[res.mut].col, 0.3)] : [])];
        a.burst ||= Array.from({ length: ordR >= 4 ? 90 : ordR >= 3 ? 70 : 50 }, (_, i) => { const ang = Math.random() * Math.PI * 2, sp0 = 40 + Math.random() * 70; return { x: cx, y: cy - 6, vx: Math.cos(ang) * sp0, vy: Math.sin(ang) * sp0 - 40, c: pal[i % pal.length], w: 1 + (i % 2), fl: Math.random() * 6 }; });
        for (const p of a.burst) { p.x += p.vx / 60; p.y += p.vy / 60; p.vx *= 0.985; p.vy = p.vy * 0.985 + 70 / 60; p.fl += 0.25; if (p.y > H2) continue; c.fillStyle = p.c; c.fillRect(Math.round(p.x), Math.round(p.y), p.w, Math.floor(p.fl) % 3 === 0 ? 1 : 2); }
      }
    }
    if (btn) button(c, btn[0], btn[1], btn[2], btn[3], btn[4], null, { color: btn[6], big: true });
    c.restore();
    // träffytan för knappen i skärmens skala
    if (btn) { ui.hit(btn[0] * Z, btn[1] * Z, btn[2] * Z, btn[3] * Z, btn[5]); if (btn[7]) ui.named.set(btn[7], { x: btn[0] * Z, y: btn[1] * Z, w: btn[2] * Z, h: btn[3] * Z }); }
    function tap() {
      if (opened) return;
      a.taps++; play('crack');
      if (a.taps >= 3) {
        play(res.ok ? 'hatch' : 'fel');
        if (res.ok && res.mut) setTimeout(() => play('mutant'), 500);
        if (res.ok) { G.st8(S().stats.hatched === 1 ? 'forsta_vinst' : 'klackt'); a.glad = RARITY[SPECIES[res.sp].rar].ord >= 2 || !!res.mut; }
      }
    }
    function finish(home) {
      M.closeAll();
      G.guideEvent?.('hatched');
      if (res.ok && home) M.show('placeDino', res.dino.id);
      else M.show('hatchery');
      if (res.ok && S().stats.hatched === 1) G.afterFirstWin?.();
      else if (a.glad) G.happyKlack?.();
    }
  };

  // ========== PLACERA EN DINOSAURIE ==========
  DRAW.placeDino = (c, id) => {
    const s = S(), d = s.dinos.find((q) => q.id === id);
    if (!d) { close(); return; }
    const sp = SPECIES[d.sp];
    const r = box(c, 380, 200, L(['Where should {0} live?', 'Var ska {0} bo?'], d.name));
    img(c, dinoIcon(d.sp, d.mut), r.x, r.y);
    text(c, spName(d.sp), r.x + 28, r.y + 2, { big: true, color: rarCol(d.sp) === '#b0a898' ? C.ink : C.ink });
    text(c, fit(L(['Needs: {0} · {1} or stronger', 'Behöver: {0} · {1} eller starkare'], L(BIOMES[sp.biome].n), L(FENCES[sp.fence].n)), r.w - 168), r.x + 28, r.y + 15, { color: C.ink2 });
    const encs = s.encs;
    // en väg vidare: ny inhägnad med rätt staket (eller forska fram det först)
    const fNeed = FENCES[sp.fence], fLocked = fNeed.need && !s.research.done.includes(fNeed.need);
    if (encs.length) {
      const lb = fLocked ? L(['Research {0}', 'Forska fram {0}'], lower(L(fNeed.n))) : L(['New enclosure: {0}', 'Ny inhägnad: {0}'], lower(L(fNeed.n)));
      const bw = Math.min(164, tw(lb) + 14);
      button(c, r.x + r.w - bw, r.y + 2, bw, 22, fit(lb, bw - 10), () => {
        if (fLocked) { M.closeAll(); M.show('research'); return; }
        M.closeAll(); G.game?.openFence(sp.fence); G.toast(L(['Draw the enclosure next to a path.', 'Rita inhägnaden bredvid en väg.']));
      }, { color: 'green', big: false, name: 'go_fence' });
    }
    if (!encs.length) {
      para(c, L(['You have no enclosure yet. Open Build and draw one!', 'Du har ingen inhägnad än. Öppna Bygg och rita en!']), r.x, r.y + 40, r.w);
      button(c, r.x + r.w / 2 - 60, r.y + 70, 120, 24, L(['Build', 'Bygg']), () => { M.closeAll(); G.game?.setMode('build'); G.game?.setTab('enc'); }, { color: 'green', icon: 'build', name: 'go_build' });
      return;
    }
    const sc = ui.scroll('placeDino', r.x, r.y + 30, r.w, r.h - 30, encs.length * 30);
    ui.clip(c, r.x, r.y + 30, r.w, r.h - 30);
    encs.forEach((e, i) => {
      const y = r.y + 30 + i * 30 - sc.y;
      const ds = encDinos(s, e), weak = e.fence < sp.fence;
      slot(c, r.x, y, r.w, 28);
      icon(c, 'fence', r.x + 4, y + 6);
      text(c, L(['Enclosure {0}', 'Inhägnad {0}'], i + 1) + `  ${e.w - 2}×${e.h - 2}`, r.x + 24, y + 5);
      text(c, fit(weak ? L(['Fence too weak – needs {0}', 'För svagt staket – behöver {0}'], lower(L(fNeed.n))) : ds.length ? ds.map((q) => spName(q.sp)).slice(0, 4).join(', ') : L(['Empty', 'Tom']), r.w - 140), r.x + 24, y + 16, { color: weak ? C.red : C.ink2 });
      // varning om köttätare
      const danger = ds.some((q) => SPECIES[q.sp].kind === 'carn' && q.sp !== d.sp) && sp.kind !== 'carn';
      if (danger) emote(c, 'fear', r.x + r.w - 104, y + 8);
      const moveIn = () => {
        const q = sim().act('place', d.id, e.id);
        if (q.ok) { M.closeAll(); G.game?.center(d.x, d.y); G.guideEvent?.('placed'); G.toast(L(['{0} moved in!', '{0} har flyttat in!'], d.name)); }
      };
      if (!weak) button(c, r.x + r.w - 88, y + 3, 82, 22, L(['Move in', 'Flytta in']), moveIn, { color: 'green', name: 'move_in_' + i });
      else if (fLocked) button(c, r.x + r.w - 88, y + 3, 82, 22, L(['Research', 'Forska']), () => { M.closeAll(); M.show('research'); }, { color: 'yellow', big: false, name: 'move_in_' + i });
      else {
        // byt staket här och flytta in direkt
        const cost = fenceUpgradeCost(e, sp.fence);
        button(c, r.x + r.w - 112, y + 3, 106, 22, L(['Upgrade {0}', 'Byt staket {0}'], num(cost)), () => {
          const u = sim().act('upgradeFence', e.id, sp.fence);
          if (u.ok) moveIn();
        }, { color: 'yellow', big: false, name: 'move_in_' + i });
      }
    });
    ui.unclip(c);
  };

  // ========== INHÄGNADEN ==========
  DRAW.enc = (c, id) => {
    const s = S(), e = s.encs.find((q) => q.id === id);
    if (!e) { close(); return; }
    const E = sim().env.get(e.id), ds = encDinos(s, e);
    const r = box(c, 430, 214, L(['Enclosure {0}', 'Inhägnad {0}'], s.encs.indexOf(e) + 1));
    text(c, `${L(FENCES[e.fence].n)} · ${e.w - 2}×${e.h - 2}`, r.x, r.y, { color: C.ink2 });
    // dinosaurierna
    if (!ds.length) para(c, L(['No dinosaurs here yet. Hatch an egg in the hatchery and move it in.', 'Inga dinosaurier här än. Kläck ett ägg i kläckeriet och flytta in den.']), r.x, r.y + 14, 190);
    ds.slice(0, 6).forEach((d, i) => {
      const y = r.y + 12 + i * 22;
      slot(c, r.x, y, 196, 20);
      img(c, dinoIcon(d.sp, d.mut), r.x - 1, y - 2);
      icon(c, sexIcon(d), r.x + 22, y + 2);
      text(c, fit(d.name + ' · ' + spName(d.sp), 112), r.x + 38, y + 3, { color: C.ink });
      bar(c, r.x + 38, y + 12, 80, d.happy, happyColor(d.happy), 4);
      if (d.grow < 1) text(c, L(['baby', 'unge']), r.x + 122, y + 11, { color: C.ink2 });
      if (d.bub) emote(c, d.bub.e, r.x + 180, y + 4);
      ui.hit(r.x, y, 196, 20, () => M.show('dino', d.id));
    });
    if (ds.length > 6) text(c, '+' + (ds.length - 6), r.x, r.y + 12 + 6 * 22);
    // boets mutationschans (rapportens del 30), när det finns ett par och plats under listan
    if (ds.length <= 5 && s.research.done.includes('r_mutant') && s.objs.some((o) => o.k === 'nest' && o.enc === e.id)) {
      const bySp = {}; for (const d of ds) (bySp[d.sp] ||= []).push(d);
      const par = Object.values(bySp).map(breedPair).filter(Boolean).sort((a, b) => nestMut(s, b) - nestMut(s, a))[0];
      if (par) {
        const y = r.y + 14 + ds.length * 22, pct = Math.round(nestMut(s, par) * 100);
        icon(c, 'egg', r.x, y - 3); text(c, L(['Nest: {0} % chance of a mutant egg', 'Boet: {0} % chans till mutantägg'], pct), r.x + 18, y, { color: C.ink });
        if (!s.research.done.includes('r_mutavel') && par.some((d) => d.mut)) text(c, fit(L(['More with Mutant breeding in the lab', 'Mer med Mutantavel i labbet']), 176), r.x + 18, y + 11, { color: C.ink2 });
        else if (s.research.done.includes('r_mutavel') && par.some((d) => d.mut)) text(c, fit(L(['Mutant parents – often their colour', 'Mutanta föräldrar – ofta deras färg']), 176), r.x + 18, y + 11, { color: C.ink2 });
      }
    }
    // foderbordet
    const fx = r.x + 206, fw = r.w - 206;
    const tr = s.objs.find((o) => o.k === 'trough' && o.enc === e.id);
    text(c, L(['Feeder', 'Foderbord']), fx, r.y, { big: true });
    if (!tr) {
      para(c, L(['Build a feeder so the dinosaurs can eat.', 'Bygg ett foderbord så att dinosaurierna kan äta.']), fx, r.y + 14, fw);
      button(c, fx, r.y + 36, 110, 22, L(['Build feeder', 'Bygg foderbord']), () => { M.closeAll(); G.game?.setMode('build'); G.game?.setTab('enc'); G.game?.setTool('trough'); }, { color: 'green', icon: 'trough', name: 'go_trough' });
    } else {
      text(c, tr.food ? `${L(FOODS[tr.food].n)}: ${tr.amt}/12` : L(['Empty', 'Tom']), fx, r.y + 14, { color: C.ink2 });
      bar(c, fx, r.y + 24, fw, tr.amt / 12, C.green2, 5);
      text(c, L(['Guess what they eat:', 'Gissa vad de äter:']), fx, r.y + 34);
      ui.named.set('food_row', { x: fx, y: r.y + 44, w: FOOD_IDS.length * 42 - 2, h: 36 });
      FOOD_IDS.forEach((f, i) => {
        const x = fx + i * 42, y = r.y + 44;
        const ok = ds.some((d) => knows(s, d.sp, f)), bad = ds.length && ds.every((d) => wrongKnown(s, d.sp, f));
        button(c, x, y, 40, 36, '', () => { const q = sim().act('feed', tr.id, f); if (q.ok) { G.guideEvent?.('fed'); if (!s.stats.matad) { s.stats.matad = 1; G.st8('matad', { mat: f }); } } }, { color: tr.food === f ? 'green' : 'yellow', icon: FOODS[f].icon, sub: String(FOODS[f].cost * 12), name: 'food_' + f });
        if (ok) icon(c, 'check', x + 26, y - 4); else if (bad) { c.fillStyle = C.red; text(c, '×', x + 31, y - 2, { big: true, color: C.red }); } else text(c, '?', x + 32, y - 2, { big: true, color: C.blue });
      });
      text(c, L(['✓ eats it  × not for them  ? untested', '✓ äter det  × inte för dem  ? inte provat']), fx, r.y + 84, { color: C.ink2 });
    }
    // trivseln
    const ny = r.y + 102;
    text(c, L(['How they feel', 'Hur de mår']), fx, ny, { big: true });
    const per = E ? Object.values(E.per) : [];
    const avg = (k) => (per.length ? per.reduce((a, p) => a + p[k], 0) / per.length : 0);
    const rows = [[['Home', 'Hemmet'], avg('biome')], [['Space', 'Plats'], avg('space')], [['Friends', 'Sällskap'], avg('social')], [['Safety', 'Trygghet'], avg('compat')]];
    rows.forEach(([n, v], i) => { const y = ny + 14 + i * 11; text(c, L(n), fx, y); bar(c, fx + 56, y + 1, fw - 60, per.length ? v : 0, happyColor(v), 5); });
    // knappar längst ner
    const by = r.y + r.h - 24;
    const waiting = s.dinos.filter((d) => !d.enc);
    button(c, r.x, by, 100, 22, L(['Add dino', 'Lägg till']), () => { if (waiting.length) M.show('pickDino', e.id); else { G.toast(['No dinosaurs waiting – hatch an egg!', 'Inga dinosaurier väntar – kläck ett ägg!']); } }, { color: 'green', icon: 'dino', disabled: !waiting.length, name: 'enc_add' });
    button(c, r.x + 104, by, 92, 22, L(['Decorate', 'Inred']), () => { M.closeAll(); G.game?.setMode('build'); G.game?.setTab('enc'); }, { icon: 'tree' });
    // hemmet (rapport 2, r2m1): när marken inte är dinons blir raden en knapp som öppnar byggläget med rätt mark vald
    const homeV = per.length ? avg('biome') : 1;
    if (ds.length && ds.length <= 4 && homeV < 0.5) {
      const B = BIOMES[SPECIES[ds[0].sp].biome], ter = B.ter.find((t) => t !== 'grass') || B.ter[0];
      const lb = L(['Home: paint {0} · {1}', 'Hemmet: måla {0} · {1}'], lower(L(TERRAIN[ter].n)), L(B.n));
      button(c, r.x, by - 26, 196, 22, fit(lb, 170), () => { M.closeAll(); G.game?.setMode('build'); G.game?.setTab('enc'); G.game?.setTool('ter_' + ter); G.game?.center((e.x + e.w / 2) * 16, (e.y + e.h / 2) * 16); G.toast(L(['Paint the ground inside the enclosure: {0}', 'Måla marken i inhägnaden: {0}'], lower(L(TERRAIN[ter].n))), 4); }, { color: 'blue', icon: TERRAIN[ter].icon, big: false, name: 'enc_paint' });
    }
    // biomtips
    const up = e.fence < 3 ? e.fence + 1 : 0;
    if (ds.length) { const sp = SPECIES[ds[0].sp], B = BIOMES[sp.biome]; text(c, fit(L(['{0} likes: {1}', '{0} trivs i: {1}'], spName(ds[0].sp), L(B.n)), fw), fx, up ? by - 10 : by + 8, { color: C.ink2 }); }
    // starkare staket utan att riva (dinosaurierna bor kvar)
    if (up) {
      const F = FENCES[up], locked = F.need && !s.research.done.includes(F.need);
      const lb = locked ? L(['{0}: research it first', '{0}: forska fram först'], L(F.n)) : L(['Upgrade to {0} · {1}', 'Byt till {0} · {1}'], lower(L(F.n)), num(fenceUpgradeCost(e, up)));
      button(c, fx, by, fw, 22, fit(lb, fw - 26), () => {
        if (locked) { M.closeAll(); M.show('research'); return; }
        const q = sim().act('upgradeFence', e.id, up);
        if (q.ok) G.toast(L(['Now a {0}!', 'Nu en {0}!'], lower(L(F.n))));
      }, { color: locked ? 'yellow' : 'blue', icon: locked ? 'lock' : 'fence', big: false, name: 'enc_fence' });
    }
  };
  DRAW.pickDino = (c, encId) => {
    const s = S(), waiting = s.dinos.filter((d) => !d.enc);
    const r = box(c, 300, 140, L(['Move in', 'Flytta in']));
    if (!waiting.length) { close(); return; }
    waiting.slice(0, 16).forEach((d, i) => {
      const x = r.x + (i % 8) * 34, y = r.y + Math.floor(i / 8) * 40;
      slot(c, x, y, 32, 36); img(c, dinoIcon(d.sp, d.mut), x + 4, y + 2); icon(c, sexIcon(d), x + 16, y + 20);
      ui.hit(x, y, 32, 36, () => { const q = sim().act('place', d.id, encId); if (q.ok) { M.hide(); G.guideEvent?.('placed'); } });
    });
  };

  // ========== DINOSAURIEN ==========
  DRAW.dino = (c, id) => {
    const s = S(), d = s.dinos.find((q) => q.id === id);
    if (!d) { close(); return; }
    const sp = SPECIES[d.sp], N = sim().dinoNeeds(d);
    const r = box(c, 380, 200, d.name);
    slot(c, r.x, r.y, 96, 80);
    const fr = dinoFrame(d.sp, { baby: d.grow < 1, anim: 'idle', frame: Math.floor(M.t * 4) % 4, mut: d.mut });
    if (fr) { const z = 1; c.drawImage(fr, r.x + 48 - fr.width * z / 2, r.y + 72 - fr.height * z, fr.width * z, fr.height * z); }
    text(c, spName(d.sp), r.x + 104, r.y, { big: true });
    icon(c, sexIcon(d), r.x + 104 + tw(spName(d.sp), true) + 4, r.y - 4);
    text(c, L(RARITY[sp.rar].n) + (d.mut ? ' · ' + L(MUTATIONS[d.mut].n) : '') + (d.grow < 1 ? ' · ' + L(['baby', 'unge']) : ''), r.x + 104, r.y + 13, { color: d.mut ? C.blue : C.ink2 });
    text(c, L(['Happiness', 'Trivsel']), r.x + 104, r.y + 26); bar(c, r.x + 160, r.y + 27, r.w - 166, d.happy, happyColor(d.happy), 6);
    const rows = [[['Food', 'Mat'], N.food], [['Home', 'Hemmet'], N.biome], [['Friends', 'Sällskap'], N.social], [['Safety', 'Trygghet'], N.compat], [['Space', 'Plats'], N.space]];
    rows.forEach(([n, v], i) => { const y = r.y + 38 + i * 9; text(c, L(n), r.x + 104, y); bar(c, r.x + 160, y + 1, r.w - 166, v, happyColor(v), 4); });
    // tips: det som drar ner mest
    const worst = rows.slice().sort((a, b) => a[1] - b[1])[0];
    const tips = { Food: ['Fill the feeder with the right food.', 'Fyll foderbordet med rätt mat.'], Home: L(['Paint {0} ground and add plants.', 'Måla mark för {0} och lägg till växter.'], lower(L(BIOMES[sp.biome].n))), Friends: [sp.social === 'herd' ? 'Herd animal: wants at least 3 of its kind.' : sp.social === 'pack' ? 'Wants at least one of its kind.' : sp.social === 'pair' ? 'Likes to live in a pair.' : 'Likes to live alone.', sp.social === 'herd' ? 'Flockdjur: vill vara minst 3 av samma art.' : sp.social === 'pack' ? 'Vill ha minst en av samma art.' : sp.social === 'pair' ? 'Vill bo i par.' : 'Vill bo ensam.'], Safety: ['Keep meat-eaters away from plant-eaters.', 'Håll köttätare borta från växtätare.'], Space: ['Make the enclosure bigger.', 'Gör inhägnaden större.'] };
    if (worst[1] < 0.75) para(c, '→ ' + L(tips[worst[0][0]]), r.x + 104, r.y + 86, r.w - 104, { color: C.ink2 });
    // kost
    text(c, L(['Diet', 'Kost']), r.x, r.y + 86, { big: true });
    FOOD_IDS.forEach((f, i) => { const x = r.x + i * 24, y = r.y + 99; icon(c, FOODS[f].icon, x, y); if (knows(s, d.sp, f)) icon(c, 'check', x + 7, y + 8); else if (wrongKnown(s, d.sp, f)) text(c, '×', x + 11, y + 9, { color: C.red, big: true }); else text(c, '?', x + 11, y + 9, { color: C.blue, big: true }); });
    para(c, L(sp.fact), r.x, r.y + 127, r.w, { color: C.ink2 });
    const by = r.y + r.h - 22;
    const val = Math.round(sp.price * (d.grow < 1 ? 0.5 : 1) * (d.mut ? 2 : 1));
    button(c, r.x, by, 110, 22, L(['Move', 'Flytta']), () => { sim().act('unplace', d.id); M.closeAll(); M.show('placeDino', d.id); }, { icon: 'move' });
    button(c, r.x + r.w - 130, by, 130, 22, L(['Sell', 'Sälj']) + ' ' + num(val), () => M.show('confirm', { title: ['Sell dinosaur', 'Sälj dinosaurie'], text: L(['Sell {0} for {1} coins?', 'Sälja {0} för {1} mynt?'], d.name, num(val)), ok: () => { sim().act('sell', d.id); M.closeAll(); } }), { color: 'red', icon: 'coin' });
  };

  // ========== FORSKNINGEN ==========
  DRAW.research = (c) => {
    const s = S();
    const r = box(c, 420, 214, L(['Research lab', 'Forskningslabb']));
    const hasLab = s.objs.some((o) => o.k === 'lab');
    icon(c, 'research', r.x, r.y - 3); text(c, L(['{0} research points', '{0} forskningspoäng'], Math.floor(s.research.rp)), r.x + 18, r.y, { big: true });
    if (!hasLab) {
      text(c, fit(s.lvl >= 2 ? L(['Build the lab to earn points.', 'Bygg labbet för att få poäng.']) : L(['The lab unlocks at park level 2.', 'Labbet låses upp på parknivå 2.']), r.w - 160 - (s.lvl >= 2 ? 96 : 0)), r.x + 160, r.y + 1, { color: C.red });
      if (s.lvl >= 2) button(c, r.x + r.w - 90, r.y - 4, 90, 18, L(['Build lab', 'Bygg labb']), () => { M.closeAll(); G.game?.setMode('build'); G.game?.setTab('core'); G.game?.setTool('lab'); }, { color: 'green', name: 'go_lab' });
    } else text(c, L(['Scientists give more points. Every new species gives points too.', 'Forskare ger fler poäng. Varje ny art ger också poäng.']), r.x + 150, r.y + 1, { color: C.ink2 });
    const list = RESEARCH.slice().sort((a, b) => (s.research.done.includes(a.id) - s.research.done.includes(b.id)) || a.lvl - b.lvl || a.rp - b.rp);
    const top = r.y + 16, h = r.h - 16, rowH = 24;
    const sc = ui.scroll('research', r.x, top, r.w, h, list.length * rowH);
    ui.clip(c, r.x, top, r.w, h);
    list.forEach((q, i) => {
      const y = top + i * rowH - sc.y;
      if (y < top - rowH || y > top + h) return;
      const done = s.research.done.includes(q.id), lvlOk = s.lvl >= q.lvl, needOk = !q.need || s.research.done.includes(q.need);
      const can = !done && lvlOk && needOk && hasLab;
      slot(c, r.x, y, r.w, rowH - 2);
      if (q.egg) img(c, dinoIcon(q.egg, null), r.x + 1, y - 1); else icon(c, 'dna', r.x + 4, y + 3);
      text(c, L(q.n), r.x + 28, y + 3, { color: done ? C.green : C.ink });
      text(c, fit(q.egg ? L(['Gives a {0} egg · {1}', 'Ger ett {0}-ägg · {1}'], spName(q.egg), L(RARITY[SPECIES[q.egg].rar].n)) : L(q.unlock), r.w - 150), r.x + 28, y + 12, { color: C.ink2 });
      if (done) { icon(c, 'check', r.x + r.w - 22, y + 3); return; }
      if (!lvlOk) { icon(c, 'lock', r.x + r.w - 88, y + 3); text(c, L(['Lv {0}', 'Nv {0}'], q.lvl), r.x + r.w - 68, y + 7, { color: C.ink2 }); return; }
      if (!needOk) { text(c, fit(L(['Needs: {0}', 'Kräver: {0}'], L(RESEARCH.find((x) => x.id === q.need).n)), 110), r.x + r.w - 114, y + 7, { color: C.ink2 }); return; }
      button(c, r.x + r.w - 82, y + 1, 78, 20, num(q.rp), () => sim().act('research', q.id), { color: can && s.research.rp >= q.rp ? 'green' : 'yellow', icon: 'research', disabled: !can || s.research.rp < q.rp, name: 'res_' + q.id });
    });
    ui.unclip(c);
  };
  G.canResearch = () => { const s = S(); return s.objs.some((o) => o.k === 'lab') && RESEARCH.some((q) => !s.research.done.includes(q.id) && s.lvl >= q.lvl && (!q.need || s.research.done.includes(q.need)) && s.research.rp >= q.rp); };

  // ========== DINOBOKEN ==========
  DRAW.book = (c, sel) => {
    const s = S();
    const r = box(c, 440, 214, L(['Dino Book', 'Dinoboken']));
    const seenN = SPECIES_IDS.filter((k) => s.seen[k]).length;
    text(c, L(['{0} of {1} species', '{0} av {1} arter'], seenN, SPECIES_IDS.length), r.x, r.y, { color: C.ink2 });
    // belöningarna (rapportens del 29): nästa bärnsten vid var femte art, guldstaty för alla mutationer av en art
    const nasta = (Math.floor(seenN / 5) + 1) * 5;
    if (nasta <= SPECIES_IDS.length) { const t = L(['{0} species: +{1}', '{0} arter: +{1}'], nasta, BOK_BARNSTEN); text(c, t, r.x + r.w - 16 - tw(t), r.y, { color: C.ink2 }); icon(c, 'amber', r.x + r.w - 15, r.y - 4); }
    const cols = SPECIES_IDS.length > 20 ? 12 : 10, cw = Math.floor((r.w - (cols - 1) * 2) / cols);   // två rader (lagunen gav 23 arter)
    SPECIES_IDS.forEach((k, i) => {
      const x = r.x + (i % cols) * (cw + 2), y = r.y + 12 + Math.floor(i / cols) * 34;
      const seen = !!s.seen[k], ix = x + ((cw - 24) >> 1);
      nine(c, sel === k ? 'tab_on' : 'slot', x, y, cw, 32);
      const ic = dinoIcon(k, null);
      if (ic) { if (seen) c.drawImage(ic, ix, y + 1); else { c.globalAlpha = 0.25; c.drawImage(ic, ix, y + 1); c.globalAlpha = 1; } }
      c.fillStyle = RARITY[SPECIES[k].rar].col; c.fillRect(x + 3, y + 27, cw - 6, 2);
      const muts = s.seen[k] ? MUT_IDS.filter((m) => s.seen[k][m]).length : 0;
      for (let m = 0; m < muts; m++) { c.fillStyle = MUTATIONS[MUT_IDS[m]].col; c.fillRect(x + 3 + m * 4, y + 24, 3, 2); }
      if (s.guldstaty?.[k]) { const sx = x + cw - 6, sy = y + 4; c.fillStyle = '#5a3818'; c.fillRect(sx - 2, sy - 1, 5, 3); c.fillRect(sx - 1, sy - 2, 3, 5); c.fillStyle = '#f6d050'; c.fillRect(sx - 1, sy, 3, 1); c.fillRect(sx, sy - 1, 1, 3); c.fillStyle = '#fff8ec'; c.fillRect(sx, sy, 1, 1); }
      ui.hit(x, y, cw, 32, () => { M.arg = k; });
    });
    if (!sel) {
      para(c, L(['Tap a species. Hatch all {0} – and find all 5 mutations of each!', 'Tryck på en art. Kläck alla {0} – och hitta alla 5 mutationer av varje!'], SPECIES_IDS.length), r.x, r.y + 86, r.w, { color: C.ink2 });
      para(c, L(['Every 5th species gives {0} amber. All 5 mutations of a species give a gold statue for your park.', 'Var femte art ger {0} bärnsten. Alla 5 mutationer av en art ger en guldstaty till parken.'], BOK_BARNSTEN), r.x, r.y + 112, r.w, { color: C.ink });
      return;
    }
    const sp = SPECIES[sel], seen = !!s.seen[sel], y = r.y + 84;
    text(c, seen ? spName(sel) : '???', r.x, y, { big: true });
    text(c, L(RARITY[sp.rar].n) + (sp.event ? ' · ' + L(['event only', 'bara i händelser']) : ''), r.x + 4 + tw(seen ? spName(sel) : '???', true) + 6, y + 2, { color: RARITY[sp.rar].col === '#b0a898' ? C.ink2 : RARITY[sp.rar].col });
    const kind = sp.kind === 'herb' ? ['Plant-eater', 'Växtätare'] : sp.kind === 'carn' ? ['Meat-eater', 'Köttätare'] : ['Eats both', 'Allätare'];
    const known = s.dietKnown[sel] || [];
    text(c, `${L(kind)} · ${L(BIOMES[sp.biome].n)} · ${L(FENCES[sp.fence].n)}`, r.x, y + 14, { color: C.ink2 });
    text(c, L(['Food:', 'Mat:']), r.x, y + 26);
    FOOD_IDS.forEach((f, i) => { const x = r.x + 30 + i * 22; icon(c, FOODS[f].icon, x, y + 22); if (known.includes(f)) icon(c, 'check', x + 7, y + 30); else if (wrongKnown(s, sel, f)) text(c, '×', x + 11, y + 31, { color: C.red, big: true }); else text(c, '?', x + 11, y + 31, { color: C.blue, big: true }); });
    if (seen) para(c, L(sp.fact), r.x + 146, y + 22, r.w - 146, { color: C.ink2 });
    else if (!sp.event) {   // rapportens del 36: en art man saknar → mysterieägget, som kan bli vilken upplåst art som helst
      text(c, fit(L(['Not found yet – mystery eggs hatch random species.', 'Inte hittad än – mysterieägg kläcker slumpade arter.']), r.w - 146), r.x + 146, y + 22, { color: C.ink2 });
      button(c, r.x + 146, y + 32, 150, 18, L(['Mystery egg', 'Mysterieägg']) + ' · ' + EGG_SHOP.mystery.amber, () => { G.st8('erbjudande_mysterieagg'); M.show('shop', 'eggs'); }, { icon: 'amber', color: 'blue', name: 'bok_mysterie' });
    }
    text(c, L(['Mutations:', 'Mutationer:']), r.x, y + 52);
    const mlist = s.seen[sel]?.frost ? [...MUT_IDS, 'frost'] : MUT_IDS, msp = Math.min(62, Math.floor((r.w - 66) / mlist.length));
    mlist.forEach((m, i) => { const has = s.seen[sel]?.[m]; const x = r.x + 66 + i * msp; c.fillStyle = has ? MUTATIONS[m].col : C.paper3; c.fillRect(x, y + 52, 7, 7); text(c, has ? L(MUTATIONS[m].n) : '?', x + 10, y + 52, { color: has ? C.ink : C.ink2 }); });
    const hittade = MUT_IDS.filter((m) => s.seen[sel]?.[m]).length;
    if (s.guldstaty?.[sel]) { c.drawImage(dinoIconGold(sel), r.x - 2, y + 58); text(c, L(['Gold statue earned – place it in Build → Guests.', 'Guldstatyn är din – ställ ut den i Bygg → Gäster.']), r.x + 26, y + 66, { color: '#a87020' }); }
    else text(c, L(['All 5 mutations give a gold statue ({0}/5)', 'Alla 5 mutationer ger en guldstaty ({0}/5)'], hittade), r.x, y + 66, { color: C.ink2 });
  };

  // ========== BUTIKEN ==========
  DRAW.shop = (c, focus) => {
    const s = S(), eggsTab = focus === 'eggs';
    const r = box(c, 440, 216, L(['Shop', 'Butik']));
    button(c, r.x, r.y - 2, 90, 18, L(['Offers', 'Erbjudanden']), () => { M.arg = null; }, { color: eggsTab ? 'yellow' : 'green' });
    button(c, r.x + 94, r.y - 2, 90, 18, L(['Egg shop', 'Äggbutik']), () => { M.arg = 'eggs'; }, { color: eggsTab ? 'green' : 'yellow', icon: 'egg', name: 'shop_eggs' });
    icon(c, 'amber', r.x + r.w - 60, r.y - 4); text(c, num(s.amber), r.x + r.w - 42, r.y, { big: true });
    const top = r.y + 20;
    if (eggsTab) {
      // på vintern (vinterparken) tre kort: vinterägget först, och mutantkortet visar bara mutationschansen
      const eggs = Object.entries(EGG_SHOP).filter(([, E]) => eventNu(E.event));
      if (eggs.length > 2) eggs.unshift(eggs.pop());
      const n = eggs.length, cw = Math.floor((r.w - (n - 1) * 4) / n);
      eggs.forEach(([k, E], i) => {
        const x = r.x + i * (cw + 4), w = cw, smal = n > 2;
        slot(c, x, top, w, 120);
        img(c, eggCanvas(k, {}), x + 8, top + 6);
        text(c, fit(L(E.n), w - 34, true), x + 30, top + 6, { big: true });
        const locked = k === 'mutant' && !s.research.done.includes('r_mutant');
        const sub = k === 'mutant' ? ['Always a mutation!', 'Alltid en mutation!'] : k === 'winter' ? ['Always frost!', 'Alltid frost!'] : k === 'fire' ? ['Rare or better!', 'Sällsynt eller bättre!'] : smal ? ['Any species', 'Vilken art som helst'] : ['Any species, always hatches', 'Vilken art som helst, kläcks alltid'];
        text(c, fit(L(sub), w - 34), x + 30, top + 18, { color: k === 'winter' ? C.blue : k === 'fire' ? '#c8503e' : C.ink2 });
        const odds = (lab, rows, ox) => { text(c, L(lab), x + ox, top + 32); rows.forEach(([col, t], j) => { const y = top + 42 + j * 9; c.fillStyle = col; c.fillRect(x + ox, y + 1, 5, 5); text(c, fit(t, w - ox - 14), x + ox + 8, y); }); };
        const rarRows = RARITIES.map((rr) => [RARITY[rr].col, `${L(RARITY[rr].n)} ${Math.round(RARITY[rr].odds * 100)} %`]);
        const mutRows = MUT_IDS.map((m) => [MUTATIONS[m].col, `${L(MUTATIONS[m].n)} ${Math.round(MUTATIONS[m].chance * 100)} %`]);
        // oddsen visas före köpet (G7)
        if (k === 'winter') {
          const steel = s.research.done.includes('r_steel'), pr = steel ? Math.round(WINTER_RAPTOR * 100) : 0;
          odds(['Odds:', 'Chans:'], [[MUTATIONS.frost.col, L(['Frost mutant {0} %', 'Frostmutant {0} %'], 100 - pr)], ['#b8d8ff', L(['Frost Raptor {0} %', 'Snöraptor {0} %'], pr)]], 8);
          para(c, (steel ? '' : L(['Frost Raptors need steel fences.', 'Snöraptorn kräver stålstängsel.']) + ' ') + L(['Only in winter, until 6 January.', 'Bara på vintern, till 6 januari.']), x + 8, top + 64, w - 16, { color: C.ink2 });
        } else if (k === 'fire') {
          const steel = s.research.done.includes('r_steel'), pr = steel ? Math.round(EMBER_CHANCE * 100) : 0, rest = RARITIES.filter((rr) => RARITY[rr].ord >= 2), tot = rest.reduce((a, rr) => a + RARITY[rr].odds, 0);
          odds(['Odds:', 'Chans:'], [['#e8604c', L(['Ember Crest {0} %', 'Glödkam {0} %'], pr)], ...rest.map((rr) => [RARITY[rr].col, `${L(RARITY[rr].n)} ${Math.round(RARITY[rr].odds / tot * (100 - pr))} %`])], 8);
          if (!steel) text(c, fit(L(['Ember Crest needs steel fences.', 'Glödkam kräver stålstängsel.']), w - 16), x + 8, top + 80, { color: C.ink2 });
        } else if (k === 'mutant' && smal) odds(['Mutation odds:', 'Mutationschans:'], mutRows, 8);
        else {
          odds(['Odds:', 'Chans:'], rarRows, 8);
          if (k === 'mutant') odds(['Mutation odds:', 'Mutationschans:'], mutRows, 104);
        }
        button(c, x + 8, top + 90, w - 16, 27, locked ? (smal ? L(['Locked', 'Låst']) : L(['Research mutation lab', 'Forska mutationslabb'])) : String(E.amber), () => { const q = sim().act('buyEgg', k); if (q.ok) { G.toast(L(['{0} is in the hatchery!', '{0} ligger i kläckeriet!'], L(E.n))); G.st8 && G.st8('agg_kopt', { agg: k }); } else if (q.amber) M.arg = null; }, { color: locked ? 'yellow' : 'green', icon: locked ? 'lock' : 'amber', sub: locked ? null : amberIPengar(E.amber), disabled: locked, name: 'buy_' + k });
      });
      if (frostSyns()) frostRad(c, r.x, top + 124, r.w);
      else text(c, L(['Amber also comes from daily rewards, goals and events.', 'Bärnsten får du också från dagens belöning, mål och händelser.']), r.x, top + 128, { color: C.ink2 });
      return;
    }
    // köpen: «Allt» överst och störst
    const ap = PRODUCTS.allt, own = owns('allt');
    nine(c, own ? 'slot' : 'btn_green', r.x, top, r.w, 38);
    icon(c, ap.icon, r.x + 6, top + 11);
    text(c, L(ap.n), r.x + 26, top + 7, { big: true, color: own ? C.ink : C.cream });
    text(c, fit(L(ap.d), r.w - 130), r.x + 26, top + 21, { color: own ? C.ink2 : C.cream });
    shopBtn(c, 'allt', r.x + r.w - 92, top + 8, 86, 22);
    const items = ORDER.filter((k) => k !== 'allt' && finns(k) && eventNu(PRODUCTS[k].event));
    // fler köp än som får plats: listan rullar (rapportens del 39), och en pil visar att det finns mer
    // Rapport 2 (r2u5): bara hela rader visas, så att ingen rad skärs av. Listan bläddras en rad i taget och
    // «▼ 2 köp till» visar att den fortsätter.
    const gTop = top + 42, gBot = r.y + r.h - 22, rows = Math.ceil(items.length / 2);
    const vis = Math.max(1, Math.floor((gBot - gTop + 2) / 32)), extra = Math.max(0, rows - vis);
    const sc = ui.scroll('shop', r.x, gTop - 3, r.w, gBot - gTop + 3, gBot - gTop + 3 + extra * 32);
    const first = Math.min(extra, Math.round(sc.y / 32));
    ui.clip(c, r.x, gTop - 3, r.w, gBot - gTop + 3);
    items.forEach((k, i) => {
      const p = PRODUCTS[k], col = i % 2, row = Math.floor(i / 2) - first;
      const w = (r.w >> 1) - 2, x = r.x + col * (w + 4), y = gTop + row * 32;
      if (row < 0 || row >= vis) return;
      slot(c, x, y, w, 30);
      // hela texten: får den inte plats på en rad går andra raden in under ikonen
      const tw1 = w - 90, dl = wrap(L(p.d), tw1);
      if (dl.length > 1) {
        icon(c, p.icon, x + 4, y + 2);
        text(c, fit(L(p.n), tw1), x + 23, y + 3); text(c, dl[0], x + 23, y + 12, { color: C.ink2 });
        text(c, fit(dl.slice(1).join(' '), w - 72), x + 5, y + 21, { color: C.ink2 });
      } else { icon(c, p.icon, x + 4, y + 7); text(c, fit(L(p.n), tw1), x + 23, y + 5); text(c, dl[0] || '', x + 23, y + 16, { color: C.ink2 }); }
      shopBtn(c, k, x + w - 64, y + 4, 60, 22);
      // etiketten sitter i kortets hörn ovanför priset, så att namnet syns
      if (p.tag) { const tg = L(['Best value', 'Bäst värde']); const tx = x + w - 4 - tw(tg) - 8; nine(c, 'tooltip', tx, y - 5, tw(tg) + 8, 11); text(c, tg, tx + 4, y - 3, { color: C.red }); }
    });
    ui.unclip(c);
    const kvar = items.length - Math.min(items.length, (first + vis) * 2);
    if (kvar > 0) {
      // typsnittet saknar ▼, så pilen ritas
      const lb = L(['{0} more – drag up', '{0} köp till – dra uppåt'], kvar), lw = tw(lb) + 22, lx = r.x + ((r.w - lw) >> 1), ly = gTop + vis * 32 - 1 + Math.round(Math.abs(Math.sin(M.t * 3)));
      nine(c, 'tooltip', lx, ly, lw, 11); text(c, lb, lx + 16, ly + 2, { color: C.ink });
      c.fillStyle = C.ink; for (let k = 0; k < 4; k++) c.fillRect(lx + 5 + k, ly + 3 + k, 7 - 2 * k, 1);
    } else if (first > 0) {
      const lb = L(['drag down for more', 'dra nedåt för fler']), lx = r.x + ((r.w - tw(lb) - 10) >> 1), ly = gTop + vis * 32 + 1;
      text(c, lb, lx + 10, ly, { color: C.ink2 }); c.fillStyle = C.ink2; for (let k = 0; k < 4; k++) c.fillRect(lx + 3 - k, ly + 1 + k, 1 + 2 * k, 1);
    }
    const yb = Math.min(gBot + 2, top + 42 + rows * 32 + 2);
    button(c, r.x, yb, 110, 18, L(['Restore purchases', 'Återställ köp']), async () => { const n = await restore(); G.toast(n === 'web' ? L(['Purchases are in the iPhone app', 'Köpen finns i iPhone-appen']) : n === 'error' ? L(['Could not reach the App Store', 'Kom inte åt App Store']) : L(['{0} purchases restored', '{0} köp återställda'], n)); }, { color: 'blue' });
    text(c, fit(L(['One-time purchases – no subscriptions. Purchases follow your Apple account.', 'Engångsköp – inga prenumerationer. Köpen följer ditt Apple-konto.']), r.w - 116), r.x + 116, yb + 5, { color: C.ink2 });
  };
  // Frostpaketet (rapport 2, r2p2): på vintern i vinterrutan och äggbutiken, tills App Store har gett ut köpet syns det inte
  const frostSyns = () => eventNu('vinter') && canBuy() && finns('frostpack') && !owns('frostpack');
  function frostRad(c, x, y, w, plats) {
    const p = PRODUCTS.frostpack;
    nine(c, 'btn_blue', x, y, w, 28);
    icon(c, p.icon, x + 5, y + 6);
    text(c, L(p.n), x + 24, y + 4, { big: true, color: C.cream });
    const d = tw(L(p.d)) <= w - 98 ? L(p.d) : L(p.dk);
    text(c, fit(d, w - 98), x + 24, y + 17, { color: C.cream });
    shopBtn(c, 'frostpack', x + w - 68, y + 3, 64, 22, plats);
  }
  function shopBtn(c, k, x, y, w, h, plats) {
    const p = PRODUCTS[k];
    if (p.once && owns(k)) { const ol = L(['✓ Owned', '✓ Upplåst']), ob = tw(ol, true) <= w - 8; button(c, x, y, w, h, ob ? ol : fit(ol, w - 6), null, { color: 'yellow', disabled: true, big: ob }); return; }
    button(c, x, y, w, h, priceText(k), async () => {
      const r = await buy(k, plats);
      if (r === 'ok') { G.reward({ cash: p.cash || 0, amber: p.amber || 0, egg: p.egg || null, eggN: p.eggN || 0, gratis: p.gratis || null, research: p.research || null }, L(['Thank you!', 'Tack!']), L(p.n)); }
      else if (r === 'web') G.toast(L(['Purchases are in the iPhone app', 'Köpen finns i iPhone-appen']));
      else if (r === 'pending') G.toast(L(['The purchase is waiting for approval', 'Köpet väntar på godkännande']));
      else if (r === 'error') G.toast(L(['Could not reach the App Store', 'Kom inte åt App Store']));
    }, { color: 'green', name: 'iap_' + k });
  }

  // ========== DAGENS BELÖNING ==========
  DRAW.daily = (c) => {
    const p = preview(), ready = giftReady();
    const r = box(c, 420, 170, L(['Daily reward', 'Dagens belöning']));
    const st = streakNow();
    // vilken dag man är på (inte hur många dagar man redan haft), och vad i morgon ger
    const dagLbl = (d) => [d.cash ? num(d.cash) : '', d.amber ? d.amber + '◆' : '', d.egg ? L(['egg', 'ägg']) : ''].filter(Boolean).join(' ');
    const head = ready ? L(['Day {0} of 7', 'Dag {0} av 7'], p.ix + 1) : L(['Next: day {0} tomorrow', 'Nästa: dag {0} i morgon'], p.ix + 1);
    icon(c, 'fire', r.x, r.y - 4); const hw = text(c, head, r.x + 18, r.y, { big: true });
    const extra = (ready ? L(['Tomorrow: {0}', 'I morgon: {0}'], dagLbl(DAILY[(p.ix + 1) % 7])) : '') + (st >= 2 ? (ready ? '  ·  ' : '') + L(['{0} days in a row', '{0} dagar i rad'], st) : '') + (p.bonus > 0 ? ` (+${Math.round(p.bonus * 100)} %)` : '');
    if (extra) text(c, fit(extra, r.w - hw - 50), r.x + 26 + hw, r.y + 3, { color: C.ink2 });
    const cw = Math.floor((r.w - 6 * 4) / 7);
    DAILY.forEach((d, i) => {
      const x = r.x + i * (cw + 4), y = r.y + 16, cur = i === p.ix, past = i < p.ix;
      nine(c, cur && ready ? 'btn_green' : past || (cur && !ready) ? 'slot' : 'panel', x, y, cw, 74);
      text(c, L(['Day {0}', 'Dag {0}'], i + 1), x + cw / 2, y + 5, { align: 'center', color: cur && ready ? C.cream : C.ink });
      if (d.egg) img(c, eggCanvas('mystery', {}), x + cw / 2 - 8, y + 18);
      else icon(c, d.amber && !d.cash ? 'amber' : 'coin', x + cw / 2 - 8, y + 22);
      const lbl = [d.cash ? num(d.cash) : '', d.amber ? d.amber + '◆' : ''].filter(Boolean).join(' ');
      text(c, fit(lbl || L(['Egg', 'Ägg']), cw - 4), x + cw / 2, y + 44, { align: 'center', color: cur && ready ? C.cream : C.ink2 });
      if (past || (cur && !ready)) icon(c, 'check', x + cw / 2 - 8, y + 54);
    });
    if (ready) button(c, r.x + r.w / 2 - 70, r.y + r.h - 26, 140, 24, L(['Collect', 'Ta emot']), () => {
      const got = claim((rw) => sim().give(rw));
      if (got) { play('gift'); M.hide(); G.reward({ cash: got.cash, amber: got.amber, egg: got.egg }, L(['Daily reward', 'Dagens belöning']), got.streak >= 2 ? L(['Day {0} of 7 · {1} days in a row', 'Dag {0} av 7 · {1} dagar i rad'], got.ix + 1, got.streak) : L(['Day {0} of 7', 'Dag {0} av 7'], got.ix + 1)); G.st8('gava'); }
    }, { color: 'green', icon: 'gift', name: 'daily_claim' });
    else text(c, L(['Come back tomorrow for the next card!', 'Kom tillbaka i morgon för nästa kort!']), r.x + r.w / 2, r.y + r.h - 18, { align: 'center', color: C.ink2 });
  };
  G.dailyReady = () => giftReady();

  // ========== PARKEN ==========
  DRAW.park = (c) => {
    const s = S(), P = s.stats.parts || {};
    const r = box(c, 380, 200, L(['Your park', 'Din park']));
    stars(c, r.x, r.y - 2, s.stats.rating);
    text(c, L(['{0} guests now · {1} want to come', '{0} gäster nu · {1} vill komma'], sim().guests.length, sim().targetGuests()), r.x + 72, r.y + 2);
    const rows = [[['Dinosaurs', 'Dinosaurier'], P.dinoScore], [['Happy dinosaurs', 'Glada dinosaurier'], P.dinoHappy], [['Happy guests', 'Glada gäster'], P.gH], [['Clean paths', 'Rena vägar'], P.clean], [['Shops and benches', 'Butiker och bänkar'], P.amen]];
    rows.forEach(([n, v], i) => { const y = r.y + 20 + i * 12; text(c, L(n), r.x, y); bar(c, r.x + 110, y + 1, 120, v || 0, happyColor(v || 0), 6); });
    // entrépriset
    const ex = r.x + 248;
    text(c, L(['Ticket price', 'Entrépris']), ex, r.y + 20, { big: true });
    iconButton(c, ex, r.y + 34, 20, 'minus', () => sim().act('entry', s.entry - 2));
    text(c, num(s.entry), ex + 42, r.y + 40, { big: true, align: 'center' });
    iconButton(c, ex + 64, r.y + 34, 20, 'plus', () => sim().act('entry', s.entry + 2));
    para(c, L(['Higher price = fewer guests. More dinosaurs = they pay more.', 'Högre pris = färre gäster. Fler dinosaurier = de betalar mer.']), ex, r.y + 60, r.w - 248, { color: C.ink2 });
    const y2 = r.y + 86;
    text(c, L(['Yesterday', 'I går']), r.x, y2, { big: true });
    text(c, L(['Income: {0}', 'Intäkter: {0}'], num(s.stats.lastIncome || 0)), r.x, y2 + 14, { color: C.green });
    text(c, L(['Costs: {0}', 'Kostnader: {0}'], num(s.stats.lastCost || 0)), r.x, y2 + 24, { color: C.red });
    text(c, L(['Day {0} · Today so far: +{1} −{2}', 'Dag {0} · Hittills i dag: +{1} −{2}'], s.day, num(s.stats.incomeDay), num(s.stats.costDay)), r.x, y2 + 36, { color: C.ink2 });
    button(c, r.x, r.y + r.h - 22, 110, 22, L(['Staff', 'Personal']), () => M.show('staff'), { icon: 'staff' });
    button(c, r.x + 114, r.y + r.h - 22, 110, 22, L(['Progress', 'Framsteg']), () => M.show('progress'), { icon: 'trophy' });
  };

  // ========== PERSONALEN ==========
  DRAW.staff = (c) => {
    const s = S();
    const r = box(c, 500, 200, L(['Staff', 'Personal']));
    const hut = s.objs.some((o) => o.k === 'staff_hut');
    const cw = Math.floor((r.w - 12) / 4);
    Object.entries(STAFF).forEach(([k, st], i) => {
      const x = r.x + i * (cw + 4), w = cw, y = r.y;
      slot(c, x, y, w, 76);
      icon(c, st.icon, x + 4, y + 4);
      text(c, fit(L(st.n), w - 26, true), x + 24, y + 6, { big: true });
      para(c, L(st.desc), x + 4, y + 22, w - 8, { color: C.ink2 });
      // nattvakten: visa taket nu och med en till (rapport 2, r2s3)
      text(c, k === 'guard' ? L(['Now: {0} h away', 'Nu: {0} h borta'], offlineCapH(s)) : L(['{0} / day', '{0} / dag'], st.wage), x + 4, y + 44, { color: k === 'guard' ? C.ink : C.ink2 });
      button(c, x + 4, y + 52, w - 8, 22, L(['Hire', 'Anställ']) + ' ' + num(st.wage * 3), () => { const q = sim().act('hire', k); if (q.ok) G.guideEvent?.('hired'); }, { color: 'green', name: 'hire_' + k });
    });
    text(c, hut ? L(['Your staff', 'Din personal']) : L(['Without a staff hut you can hire 2. Build one for more.', 'Utan personalstuga kan du anställa 2. Bygg en för fler.']), r.x, r.y + 84, { color: hut ? C.ink : C.ink2 });
    s.staff.forEach((p, i) => {
      const x = r.x + (i % 4) * 92, y = r.y + 96 + Math.floor(i / 4) * 27;
      slot(c, x, y, 90, 25); icon(c, STAFF[p.role].icon, x + 2, y + 4); text(c, fit(p.name, 42), x + 20, y + 9);
      // säg upp först efter en fråga (krysset satt tätt och sade upp direkt)
      iconButton(c, x + 66, y + 1, 23, 'close', () => M.show('confirm', { title: L(['Fire {0}?', 'Säga upp {0}?'], p.name), text: L(['{0} ({1}) stops working in your park.', '{0} ({1}) slutar arbeta i din park.'], p.name, lower(L(STAFF[p.role].n))), ok: () => sim().act('fire', p.id) }), { color: 'red', name: 'fire_' + i });
    });
  };

  // ========== FÖREMÅL OCH GÄSTER ==========
  DRAW.obj = (c, id) => {
    const s = S(), o = s.objs.find((q) => q.id === id);
    if (!o) { close(); return; }
    const b = BUILD[o.k];
    // kioskerna (rapportens del 27): intäkt per dag, pris −/+ och nivå 2–3
    if (b.sell) {
      const lvl = o.lvl || 1, pris = sim().shopPrice(o), step = o.step || 0, ink = o.ink || { idag: 0, kidag: 0, igar: 0, kigar: 0 };
      const r = box(c, 300, 156, L(b.n) + (lvl > 1 ? ' ' + '★'.repeat(Math.min(2, lvl - 1)) : ''));
      icon(c, b.icon, r.x, r.y);
      text(c, L(['Level {0} of {1}', 'Nivå {0} av {1}'], lvl, KIOSK_MAX), r.x + 20, r.y + 1, { big: true });
      text(c, fit(L(['Today: {0} coins from {1} guests', 'I dag: {0} mynt från {1} gäster'], num(ink.idag), ink.kidag), r.w - 20), r.x + 20, r.y + 14);
      text(c, fit(L(['Yesterday: {0} coins from {1} guests', 'I går: {0} mynt från {1} gäster'], num(ink.igar), ink.kigar), r.w - 20), r.x + 20, r.y + 24, { color: C.ink2 });
      // priset
      const py = r.y + 40;
      text(c, L(['Price:', 'Pris:']), r.x, py + 5);
      const px = r.x + tw(L(['Price:', 'Pris:'])) + 6;
      iconButton(c, px, py, 20, 'minus', () => sim().act('shopStep', o.id, -1), { color: step <= -2 ? 'yellow' : 'green', disabled: step <= -2, name: 'pris_minus' });
      icon(c, 'coin', px + 24, py + 2); text(c, String(pris), px + 42, py + 4, { big: true });
      iconButton(c, px + 66, py, 20, 'plus', () => sim().act('shopStep', o.id, 1), { color: step >= 2 ? 'yellow' : 'green', disabled: step >= 2, name: 'pris_plus' });
      const tips = step < 0 ? ['Cheap: more guests come and they get happier.', 'Billigt: fler gäster kommer och blir gladare.'] : step > 0 ? ['Expensive: more coins each, but some guests walk away.', 'Dyrt: mer per köp, men en del gäster går förbi.'] : ['Normal price. Try cheaper or more expensive.', 'Vanligt pris. Prova billigare eller dyrare.'];
      para(c, L(tips), px + 92, py, r.x + r.w - px - 92, { color: C.ink2 });
      // nivån
      const uy = r.y + 70;
      if (lvl < KIOSK_MAX) {
        const cost = sim().shopUpCost(o);
        para(c, L(['Next level: +{0} % price without losing guests, faster service and room for more in the queue.', 'Nästa nivå: +{0} % pris utan att tappa gäster, snabbare service och plats för fler i kön.'], kioskSteg(o.k, lvl)), r.x, uy, r.w, { color: C.ink });
        button(c, r.x + r.w - 150, r.y + r.h - 22, 150, 22, L(['Level {0}: {1}', 'Nivå {0}: {1}'], lvl + 1, num(cost)), () => { const q = sim().act('shopUp', o.id); if (q.ok) { play('fanfare'); G.toast(L(['{0} is now level {1}!', '{0} har nu nivå {1}!'], L(b.n), q.lvl)); } }, { color: S().cash >= cost ? 'green' : 'yellow', icon: 'coin', name: 'kiosk_upp' });
      } else text(c, L(['Highest level – the best kiosk in the park!', 'Högsta nivån – parkens bästa kiosk!']), r.x, uy, { color: C.green || C.ink });
      button(c, r.x, r.y + r.h - 22, 100, 22, L(['Remove', 'Riv']), () => M.show('confirm', { title: L(['Remove {0}?', 'Riva {0}?'], L(b.n)), text: L(['You get {0} coins back.', 'Du får {0} mynt tillbaka.'], num(sim().rivPengar(o))), ok: () => { sim().act('bulldoze', o.x, o.y); M.closeAll(); } }), { color: 'red', icon: 'bulldoze', name: 'obj_remove' });
      return;
    }
    const r = box(c, 260, 120, L(b.n));
    icon(c, b.icon, r.x, r.y);
    if (o.k === 'bin') { text(c, L(['Full: {0} of 12', 'Fylld: {0} av 12'], o.fill || 0), r.x + 20, r.y + 4); text(c, L(['A janitor empties it.', 'En städare tömmer den.']), r.x + 20, r.y + 16, { color: C.ink2 }); }
    else if (o.k === 'bench_roof') { text(c, L(['Two guests stay dry here when it rains.', 'Två gäster håller sig torra här när det regnar.']), r.x + 20, r.y + 4); text(c, L(['Dry guests give a tip after the shower.', 'Torra gäster ger dricks efter skuren.']), r.x + 20, r.y + 16, { color: C.ink2 }); }
    else text(c, L(['Makes guests happier.', 'Gör gästerna gladare.']), r.x + 20, r.y + 4);
    if (b.cat === 'shop' && !sim().guests && false) { /* inget */ }
    button(c, r.x, r.y + r.h - 22, 110, 22, L(['Remove', 'Riv']), () => M.show('confirm', { title: L(['Remove {0}?', 'Riva {0}?'], L(b.n)), text: L(['You get {0} coins back.', 'Du får {0} mynt tillbaka.'], num(sim().rivPengar(o))), ok: () => { sim().act('bulldoze', o.x, o.y); M.closeAll(); } }), { color: 'red', icon: 'bulldoze', name: 'obj_remove' });
  };
  DRAW.guest = (c, id) => {
    const g = sim().guests.find((q) => q.id === id);
    if (!g) { close(); return; }
    const r = box(c, 240, g.vip ? 152 : 130, L(['Guest', 'Gäst']));
    const rows = [[['Happy', 'Glad'], g.happy], [['Full', 'Mätt'], 1 - g.hunger], [['Not thirsty', 'Inte törstig'], 1 - g.thirst], [['Energy', 'Ork'], g.energy], [['Toilet', 'Toalett'], 1 - g.bladder]];
    rows.forEach(([n, v], i) => { const y = r.y + i * 12; text(c, L(n), r.x, y); bar(c, r.x + 80, y + 1, r.w - 84, v, happyColor(v), 6); });
    const regnar = sim().regn?.pa;
    const think = g.skydd ? (g.regnLask ? ['A hot Lava Soda under a roof – perfect!', 'En varm Lavaläsk under tak – perfekt!'] : ['Good thing there is a roof here!', 'Tur att det finns tak här!'])
      : regnar && g.wet > 0.3 ? ['I am soaking wet! Where can I get under a roof?', 'Jag är genomblöt! Var finns det tak?']
      : regnar ? ['It is raining! I need to find a roof.', 'Det regnar! Jag måste hitta tak.']
      : g.wet > 0.3 ? ['Brr, my clothes are still wet.', 'Brr, kläderna är fortfarande blöta.']
      : g.trash ? ['Where is a bin?', 'Var finns en soptunna?'] : g.hunger > 0.7 ? ['I am hungry!', 'Jag är hungrig!'] : g.thirst > 0.7 ? ['I am thirsty!', 'Jag är törstig!'] : g.bladder > 0.7 ? ['I need a toilet!', 'Jag måste på toa!'] : g.energy < 0.3 ? ['I need to sit down.', 'Jag måste sätta mig.'] : g.happy > 0.7 ? ['What a great park!', 'Vilken härlig park!'] : ['I want to see more dinosaurs.', 'Jag vill se fler dinosaurier.'];
    text(c, '«' + L(think) + '»', r.x, r.y + 66, { color: C.ink2 });
    if (g.vip) { text(c, fit(L(['VIP guest: wants to see a {0}', 'VIP-gäst: vill se en {0}'], spName(g.vip)), r.w), r.x, r.y + 80, { color: C.ink }); button(c, r.x, r.y + r.h - 22, r.w, 20, L(['Tasks', 'Uppdrag']), () => M.show('quests'), { color: 'blue', icon: 'trophy', name: 'vip_uppdrag' }); }
  };

  // ========== PROGRESSIONEN ==========
  // ========== DAGENS UPPDRAG (rapportens del 24) ==========
  DRAW.quests = (c) => {
    const s = S(), Q = quests(s), V = vip(s), vy = V ? 40 : 0;
    Q.sett = true;
    const r = box(c, 300, 150 + vy, L(['Today\'s tasks', 'Dagens uppdrag']));
    // VIP-gästens önskemål överst (rapport 2, r2s4)
    if (V) {
      nine(c, V.klar ? 'slot' : 'btn_yellow', r.x, r.y, r.w, 36);
      img(c, dinoIcon(V.sp, null), r.x + 3, r.y + 4);
      text(c, fit(L(['VIP guest: wants to see a {0}', 'VIP-gäst: vill se en {0}'], spName(V.sp)), r.w - 120), r.x + 32, r.y + 6, { color: C.ink });
      text(c, fit(V.klar ? L(['Seen! Higher rating today', 'Sedd! Högre betyg i dag']) : L(['{0} left · {1} amber + rating', '{0} kvar · {1} bärnsten + betyg'], timeLeft(vipKvar()).replace(/ \d+s$/, ''), VIP_AMBER), r.w - 120), r.x + 32, r.y + 20, { color: C.ink2 });
      if (V.hamtad) icon(c, 'check', r.x + r.w - 26, r.y + 10);
      else if (V.klar) button(c, r.x + r.w - 84, r.y + 8, 80, 20, L(['Collect', 'Hämta']) + ' ' + VIP_AMBER + '◆', () => { V.hamtad = true; sim().give({ amber: VIP_AMBER }); play('cash'); G.st8('vip_hamtad'); }, { color: 'green', name: 'vip_hamta' });
      else button(c, r.x + r.w - 84, r.y + 8, 80, 20, L(['Dino Book', 'Dinoboken']), () => M.show('book', V.sp), { color: 'blue', name: 'vip_bok' });
    }
    text(c, fit(L(['New tasks every day. Each gives {0} amber.', 'Nya uppdrag varje dag. Varje ger {0} bärnsten.'], QUEST_AMBER), r.w), r.x, r.y + vy, { color: C.ink2 });
    Q.list.forEach((q, i) => {
      const d = questDef(q.id), y = r.y + vy + 13 + i * 30, p = questProg(s, q), done = questDone(s, q);
      slot(c, r.x, y, r.w, 27);
      icon(c, d.icon, r.x + 3, y + 5);
      text(c, fit(L(d.n, num(q.mal)), r.w - 110), r.x + 22, y + 4, { color: q.hamtad ? C.ink2 : C.ink });
      bar(c, r.x + 22, y + 16, r.w - 152, p / q.mal, done ? C.green2 : C.gold, 5);
      text(c, `${num(p)}/${num(q.mal)}`, r.x + r.w - 90, y + 15, { color: C.ink2, align: 'right' });
      if (q.hamtad) icon(c, 'check', r.x + r.w - 26, y + 5);
      else button(c, r.x + r.w - 84, y + 4, 80, 19, (done ? L(['Collect', 'Hämta']) : '') + ' ' + QUEST_AMBER + '◆', done ? () => { q.hamtad = true; sim().give({ amber: QUEST_AMBER }); play('cash'); G.st8('uppdrag', { id: q.id }); } : null, { color: done ? 'green' : 'yellow', disabled: !done, name: 'quest_' + i });
    });
    const by = r.y + vy + 13 + 3 * 30 + 2, alla = Q.list.every((q) => q.hamtad);
    icon(c, 'trophy', r.x + 3, by + 2);
    text(c, fit(L(['All three: bonus {0} amber', 'Alla tre: bonus {0} bärnsten'], QUEST_BONUS), r.w - 110), r.x + 22, by + 6, { color: C.ink });
    if (Q.bonus) icon(c, 'check', r.x + r.w - 26, by + 2);
    else button(c, r.x + r.w - 84, by + 1, 80, 19, (alla ? L(['Collect', 'Hämta']) : '') + ' ' + QUEST_BONUS + '◆', alla ? () => { Q.bonus = true; sim().give({ amber: QUEST_BONUS }); M.hide(); G.reward({ amber: QUEST_BONUS }, L(['All tasks done!', 'Alla uppdrag klara!']), L(['New tasks tomorrow', 'Nya uppdrag i morgon'])); G.st8('uppdrag_alla'); } : null, { color: alla ? 'green' : 'yellow', disabled: !alla, name: 'quest_bonus' });
  };

  DRAW.progress = (c) => {
    const s = S();
    const r = box(c, 420, 214, L(['Progress', 'Framsteg']));
    text(c, L(['Park level {0}', 'Parknivå {0}'], s.lvl), r.x, r.y, { big: true });
    bar(c, r.x + 100, r.y + 2, 150, s.lvl >= MAX_LEVEL ? 1 : s.xp / xpFor(s.lvl), '#a874d0', 7);
    text(c, s.lvl >= MAX_LEVEL ? 'MAX' : `${Math.floor(s.xp)} / ${xpFor(s.lvl)} XP`, r.x + 256, r.y + 2, { color: C.ink2 });
    const top = r.y + 16, h = r.h - 16, rowH = 22;
    const levels = []; for (let l = 2; l <= MAX_LEVEL; l++) levels.push(l);
    const sc = ui.scroll('progress', r.x, top, r.w, h, levels.length * rowH);
    if (M.t < 0.05) sc.y = Math.max(0, (s.lvl - 3) * rowH);
    ui.clip(c, r.x, top, r.w, h);
    levels.forEach((l, i) => {
      const y = top + i * rowH - sc.y; if (y < top - rowH || y > top + h) return;
      const got = s.lvl >= l, next = s.lvl + 1 === l;
      nine(c, next ? 'tab_on' : 'slot', r.x, y, r.w, rowH - 2);
      text(c, L(['Lv {0}', 'Nv {0}'], l), r.x + 4, y + 6, { big: true, color: got ? C.green : C.ink });
      const un = unlocksAt(l).map((u) => u.t === 'build' ? L(BUILD[u.k].n) : u.t === 'research' ? L(RESEARCH.find((q) => q.id === u.k).n) : L(['more land', 'mer mark'])).join(' · ');
      text(c, fit(un || L(['More guests can come', 'Fler gäster kan komma']), r.w - 70), r.x + 46, y + 6, { color: got ? C.ink2 : C.ink });
      icon(c, got ? 'check' : next ? 'arrow_left' : 'lock', r.x + r.w - 20, y + 2);
    });
    ui.unclip(c);
  };

  // ========== PAUS OCH INSTÄLLNINGAR ==========
  DRAW.pause = (c) => {
    const gc = gcFinns();   // Topplistor (r2s6) bara i appen från bygge 1.1, där Game Center-pluginen finns
    const r = box(c, 220, gc ? 226 : 200, L(['Paused', 'Paus']));
    let i = 0;
    const b = (lbl, f, o = {}) => button(c, r.x, r.y + (i++) * 26, r.w, 22, lbl, f, o);
    b(L(['Continue', 'Fortsätt']), () => M.closeAll(), { color: 'green', icon: 'play' });
    b(L(['Settings', 'Inställningar']), () => M.show('settings'), { icon: 'settings' });
    if (gc) b(L(['Leaderboards', 'Topplistor']), () => { visaTopplistor(); }, { icon: 'trophy', name: 'pause_topp' });
    b(L(['Park photo', 'Parkbild']), () => { foto = null; M.show('foto'); G.st8('parkfoto'); }, { icon: 'camera', name: 'pause_foto' });
    b(L(['Tell a friend', 'Tipsa en vän']), () => G.share(), { icon: 'share' });
    b(L(['More games', 'Fler spel']), () => M.show('more'), { icon: 'more' });
    b(L(['Main menu', 'Till start']), () => { M.closeAll(); G.goto('start'); }, { icon: 'back' });
  };
  // ========== PARKBILDEN (rapportens del 32) ==========
  let foto = null, fotoDelar = false;
  DRAW.foto = (c) => {
    const r = box(c, 400, 196, L(['Park photo', 'Parkbild']));
    if (!foto) foto = parkFoto(G);
    // förhandsbilden i halv storlek (utjämnad, bara som tumnagel)
    const pw = foto.width >> 1, ph = foto.height >> 1;
    c.save(); c.imageSmoothingEnabled = true; c.drawImage(foto, r.x, r.y, pw, ph); c.restore();
    const x = r.x + pw + 10, w = r.w - pw - 10;
    para(c, L(['Share a picture of your park – it comes with a link to the game.', 'Dela en bild av din park – den skickas med en länk till spelet.']), x, r.y + 2, w, { color: C.ink });
    button(c, x, r.y + 64, w, 24, L(['Share', 'Dela']), async () => {
      if (fotoDelar) return; fotoDelar = true;
      const q = await delaFoto(G, foto); fotoDelar = false;
      if (q === 'delad') G.st8('parkfoto_delad');
      if (q === 'lank') G.toast(L(['The picture is saved – the link to the game is shared.', 'Bilden är sparad – länken till spelet delas.']));
    }, { color: 'green', icon: 'share', name: 'foto_dela' });
    button(c, x, r.y + 94, w, 22, L(['New photo', 'Ny bild']), () => { foto = parkFoto(G); }, { icon: 'camera', name: 'foto_ny' });
  };
  DRAW.settings = (c) => {
    const r = box(c, 380, 200, L(['Settings', 'Inställningar']));
    const half = (r.w >> 1) - 2;
    const b = (col, row, lbl, f, o = {}) => button(c, r.x + col * (half + 4), r.y + row * 25, half, 22, lbl, f, o);
    b(0, 0, L(['Music', 'Musik']) + ': ' + (isMusicOff() ? L(['off', 'av']) : L(['on', 'på'])), () => setMusicOff(!isMusicOff()), { icon: 'music' });
    b(1, 0, L(['Sound', 'Ljud']) + ': ' + (isMuted() ? L(['off', 'av']) : L(['on', 'på'])), () => setMuted(!isMuted()), { icon: 'sound' });
    b(0, 1, L(['Notifications', 'Notiser']) + ': ' + (notisOn() ? L(['on', 'på']) : L(['off', 'av'])), () => setNotis(!notisOn()), { icon: 'bell' });
    b(1, 1, langName(), () => M.show('lang'), { icon: 'flag' });
    b(0, 2, L(['Restore purchases', 'Återställ köp']), async () => { const n = await restore(); G.toast(n === 'web' ? L(['Purchases are in the iPhone app', 'Köpen finns i iPhone-appen']) : n === 'error' ? L(['Could not reach the App Store', 'Kom inte åt App Store']) : L(['{0} purchases restored', '{0} köp återställda'], n)); }, { icon: 'shop' });
    b(1, 2, L(['Rate the game', 'Betygsätt spelet']), () => G.openUrl(`https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`), { icon: 'star' });
    b(0, 3, L(['Share', 'Dela']), () => G.share(), { icon: 'share' });
    b(1, 3, L(['Show the guide again', 'Visa guiden igen']), () => { M.closeAll(); G.restartGuide(); }, { icon: 'info' });
    b(0, 4, L(['More games', 'Fler spel']), () => M.show('more'), { icon: 'more' });
    b(1, 4, L(['Privacy & support', 'Integritet och support']), () => G.openUrl('https://8bitcat.github.io/dino-zoo-tycoon/privacy.html'), { icon: 'info' });
    // miljöljudet (djurparksljud i parken) har egen av/på, men bara när Carl godkänt en slinga (sound.js MILJO_GODKANDA)
    if (hasMiljo()) b(1, 5, L(['Park sounds', 'Parkljud']) + ': ' + (isMiljoOff() ? L(['off', 'av']) : L(['on', 'på'])), () => setMiljoOff(!isMiljoOff()), { icon: 'sound' });
    b(0, 5, L(['Start a new park', 'Börja om med ny park']), () => M.show('confirm', { title: ['New park', 'Ny park'], text: ['Start over? Your purchases are kept.', 'Börja om? Dina köp finns kvar.'], ok: () => G.newPark() }), { color: 'red' });
    text(c, `v${VERSION}`, r.x + r.w, r.y + r.h - 6, { align: 'right', color: C.ink2 });
  };
  DRAW.lang = (c) => {
    const r = box(c, 360, 170, L(['Language', 'Språk']));
    LANGS.forEach(([id, name], i) => {
      const x = r.x + (i % 3) * 116, y = r.y + Math.floor(i / 3) * 24;
      button(c, x, y, 112, 21, name, async () => { await setLang(id); location.reload(); }, { color: id === LANG ? 'green' : 'yellow' });
    });
  };

  // ========== FLER SPEL ==========
  DRAW.more = (c) => {
    const r = box(c, 420, 200, L(['More games from 8bitcat', 'Fler spel från 8bitcat']));
    const list = G.moreGames?.() || [];
    if (!list.length) { text(c, L(['Loading…', 'Laddar …']), r.x, r.y); return; }
    const sc = ui.scroll('more', r.x, r.y, r.w, r.h, Math.ceil(list.length / 2) * 36);
    ui.clip(c, r.x, r.y, r.w, r.h);
    list.forEach((a, i) => {
      const x = r.x + (i % 2) * ((r.w >> 1) + 2), y = r.y + Math.floor(i / 2) * 36 - sc.y, w = (r.w >> 1) - 2;
      slot(c, x, y, w, 34);
      if (a.img?.complete && a.img.naturalWidth) c.drawImage(a.img, x + 3, y + 3, 28, 28);
      text(c, fit(a.namn, w - 40), x + 36, y + 8);
      text(c, fit(a.genre || '', w - 40), x + 36, y + 19, { color: C.ink2 });
      ui.hit(x, y, w, 34, () => { try { window.stats8?.flerSpel?.(String(a.bundle).split('.').pop() || 'okand'); } catch { /* ingen statistik */ } G.openUrl(a.url); });
    });
    ui.unclip(c);
  };

  // ========== SMÅ RUTOR ==========
  // ========== UTGRÄVNINGAR (rapport 2, r2s1) ==========
  const FYND = { research: ['Research', 'Forskning'], egg: ['Eggs', 'Ägg'], amber: ['Amber', 'Bärnsten'] };
  DRAW.dig = (c) => {
    const s = S(), ute = s.dig, klar = digReady(s);
    const r = box(c, 420, 180, L(['Dig sites', 'Utgrävningar']));
    text(c, fit(L(['Send a team to dig. It comes back even if you close the game.', 'Skicka ett team att gräva. Det kommer tillbaka även om du stänger spelet.']), r.w), r.x, r.y, { color: C.ink2 });
    const cw = Math.floor((r.w - 8) / 3), ch = 96, y = r.y + 12;
    SITE_IDS.forEach((id, i) => {
      const P = SITES[id], x = r.x + i * (cw + 4), har = ute?.site === id;
      slot(c, x, y, cw, ch);
      icon(c, P.ter, x + cw - 20, y + 4);
      text(c, fit(L(P.n), cw - 26), x + 5, y + 6, { big: true });
      text(c, L(['{0} h away', '{0} h borta'], P.h), x + 5, y + 21, { color: C.ink2 });
      text(c, L(['Finds:', 'Hittar:']), x + 5, y + 33, { color: C.ink2 });
      P.finds.split(' ').forEach((f, j) => { icon(c, f, x + 4 + j * 18, y + 42); });
      text(c, fit(P.finds.split(' ').map((f) => lower(L(FYND[f]))).join(', '), cw - 8), x + 5, y + 61, { color: C.ink2 });
      if (har) text(c, fit(klar ? L(['The team is back!', 'Teamet är hemma!']) : L(['The team is digging here', 'Teamet gräver här']), cw - 8), x + cw / 2, y + ch - 18, { align: 'center', color: klar ? C.green2 : C.ink });
      else button(c, x + 4, y + ch - 26, cw - 8, 22, L(['Send', 'Skicka']) + ' · ' + num(P.cost), () => { const q = sim().act('digSend', id); if (!q.ok && q.money) G.openShop?.('cash'); }, { icon: 'coin', color: ute ? 'yellow' : 'green', disabled: !!ute || s.cash < P.cost, name: 'dig_' + id });
    });
    // teamets läge
    const y2 = y + ch + 8;
    if (ute && klar) {
      button(c, r.x + r.w / 2 - 80, y2 + 4, 160, 26, L(['Open the finds', 'Öppna fynden']), () => {
        const q = sim().act('digClaim'); if (q.ok) { G.st8?.('grav_hem', { plats: q.site }); M.hide(); G.reward(q.r, ['The dig team is back!', 'Grävteamet är tillbaka!'], SITES[q.site].n); }
      }, { color: 'green', icon: 'gift', name: 'dig_claim' });
    } else if (ute) {
      const left = digLeft(s);
      text(c, L(['The team is digging in {0}', 'Teamet gräver i {0}'], L(SITES[ute.site].n)), r.x, y2, { big: true });
      bar(c, r.x, y2 + 16, r.w - 140, 1 - left / ute.dur, C.gold, 6);
      text(c, timeLeft(left), r.x, y2 + 26);
      text(c, fit(L(['Home now:', 'Hem nu:']), 60), r.x + r.w - 128, y2 + 18, { color: C.ink2 });
      button(c, r.x + r.w - 64, y2 + 8, 64, 27, String(hemNuCost(s)), () => { const q = sim().act('digHome'); if (!q.ok && q.amber) G.openShop('amber2'); }, { icon: 'amber', color: 'blue', sub: amberIPengar(hemNuCost(s)), name: 'dig_home' });
    } else {
      text(c, fit(L(['Pick a dig site. You get a notification when the team is back.', 'Välj en plats. Du får en notis när teamet är hemma.']), r.w), r.x, y2 + 6, { color: C.ink2 });
      if (s.digN) text(c, L(['Digs so far: {0}', 'Utgrävningar hittills: {0}'], s.digN), r.x, y2 + 20, { color: C.ink2 });
    }
  };
  DRAW.reward = (c, a) => {
    const lines = rewardLines(a.r);
    const r = box(c, 240, 76 + lines.length * 20, a.title ? L(a.title) : L(['Reward', 'Belöning']), null);
    if (a.sub) text(c, fit(L(a.sub), r.w), r.x + r.w / 2, r.y, { align: 'center', color: C.ink2 });
    lines.forEach(([ic, t], i) => { const y = r.y + 14 + i * 20; if (ic === 'egg') img(c, eggCanvas(a.r.egg, {}), r.x + r.w / 2 - 50, y - 4); else icon(c, ic, r.x + r.w / 2 - 50, y); text(c, t, r.x + r.w / 2 - 28, y + 4, { big: true }); });
    a.conf ||= Array.from({ length: 24 }, () => ({ x: Math.random() * ui.W, y: -Math.random() * 60, v: 30 + Math.random() * 40, c: [C.gold, '#e8604c', '#86c04a', '#5a90dc'][(Math.random() * 4) | 0] }));
    for (const p of a.conf) { p.y += p.v / 60; c.fillStyle = p.c; c.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
    // nästa mål: «Visa var» tar spelaren dit det görs (rapportens del 11)
    if (a.go) {
      button(c, r.x + r.w / 2 - 104, r.y + r.h - 24, 100, 22, L(['Show me', 'Visa var']), () => { M.closeAll(); a.go(); }, { color: 'blue', icon: 'flag', name: 'reward_go' });
      button(c, r.x + r.w / 2 + 4, r.y + r.h - 24, 100, 22, L(['Great!', 'Toppen!']), () => M.hide(), { color: 'green', name: 'reward_ok' });
    } else button(c, r.x + r.w / 2 - 50, r.y + r.h - 24, 100, 22, L(['Great!', 'Toppen!']), () => M.hide(), { color: 'green', name: 'reward_ok' });
  };
  DRAW.confirm = (c, a) => {
    const r = box(c, 260, 110, L(a.title));
    para(c, L(a.text), r.x, r.y, r.w);
    button(c, r.x, r.y + r.h - 22, 110, 22, L(['No', 'Nej']), () => M.hide());
    button(c, r.x + r.w - 110, r.y + r.h - 22, 110, 22, L(['Yes', 'Ja']), () => { M.hide(); a.ok(); }, { color: 'green' });
  };
  DRAW.notis = (c) => {
    const r = box(c, 280, 130, L(['Hatching reminders?', 'Påminnelser om äggen?']), null);
    para(c, L(['We can tell you when an egg is ready to hatch, and when a friend is playing. No ads, ever.', 'Vi kan säga till när ett ägg är redo att kläckas och när en vän spelar. Aldrig reklam.']), r.x, r.y, r.w);
    button(c, r.x, r.y + r.h - 22, 110, 22, L(['Not now', 'Inte nu']), () => { declineAsk(); M.hide(); });
    button(c, r.x + r.w - 120, r.y + r.h - 22, 120, 22, L(['Yes please', 'Ja tack']), () => { M.hide(); askOnce(); }, { color: 'green' });
  };
  DRAW.level = (c, lvl) => {
    const un = unlocksAt(lvl);
    const r = box(c, 260, 92 + Math.min(4, un.length) * 12, L(['Park level {0}!', 'Parknivå {0}!'], lvl), null);
    text(c, L(['New for you:', 'Nytt för dig:']), r.x, r.y, { big: true });
    (un.length ? un : [{ t: 'g' }]).slice(0, 4).forEach((u, i) => text(c, '• ' + (u.t === 'build' ? L(BUILD[u.k].n) : u.t === 'research' ? L(RESEARCH.find((q) => q.id === u.k).n) + ' ' + L(['(research)', '(forskning)']) : u.t === 'land' ? L(['Cheaper land nearby', 'Mer mark att köpa']) : L(['More guests come', 'Fler gäster kommer'])), r.x, r.y + 14 + i * 12));
    if (un.some((u) => u.t === 'build' && u.k === 'lab') && !S().objs.some((o) => o.k === 'lab')) {
      button(c, r.x, r.y + r.h - 22, 120, 22, L(['Build the lab', 'Bygg labbet']), () => { M.closeAll(); G.game?.setMode('build'); G.game?.setTab('core'); G.game?.setTool('lab'); }, { color: 'blue', icon: 'research', name: 'level_lab' });
      button(c, r.x + r.w - 100, r.y + r.h - 22, 100, 22, L(['Great!', 'Toppen!']), () => M.hide(), { color: 'green' });
    } else button(c, r.x + r.w / 2 - 50, r.y + r.h - 22, 100, 22, L(['Great!', 'Toppen!']), () => M.hide(), { color: 'green' });
  };
  // välkommen tillbaka: pengarna och vad som hänt i parken (rapportens del 15)
  DRAW.offline = (c, a) => {
    const news = [];
    if (a.eggs) news.push(['egg', L(['{0} egg(s) ready to hatch', '{0} ägg redo att kläckas'], a.eggs), () => M.show('hatchery')]);
    if (a.nests) news.push(['nest', L(['{0} egg(s) in the nests', '{0} ägg i bona'], a.nests), null]);
    if (a.grown) news.push(['star', L(['{0} dinosaur(s) grew up', '{0} dinosaurier har vuxit upp'], a.grown), null]);
    if (a.hungry) news.push(['trough', L(['{0} feeder(s) are empty', '{0} foderbord är tomma'], a.hungry), null]);
    if (a.guests) news.push(['guest', L(['{0} guests in the park', '{0} gäster i parken'], a.guests), null]);
    const r = box(c, 260, 88 + (a.cash ? 44 : 0) + news.length * 16, L(['Welcome back!', 'Välkommen tillbaka!']), null);
    let y = r.y;
    if (a.cash) {
      text(c, fit(L(['Your park earned money while you were away.', 'Parken har tjänat pengar medan du var borta.']), r.w), r.x, y);
      icon(c, 'coin', r.x + r.w / 2 - 40, y + 11); text(c, '+' + num(a.cash), r.x + r.w / 2 - 20, y + 15, { big: true });
      // taket (rapport 2, r2s3): hur många timmar parken tjänade, och att nattvakten höjer det
      const cap = a.capH || 2;
      text(c, fit(a.capped ? (cap === 2 ? L(['Earned for {0} h (the most). A night guard gives 4 h.', 'Tjänade i {0} h (taket). En nattvakt ger 4 h.'], cap) : cap === 4 ? L(['Earned for {0} h (the most). Two night guards give 8 h.', 'Tjänade i {0} h (taket). Två nattvakter ger 8 h.'], cap) : L(['Earned for {0} h (the most).', 'Tjänade i {0} h (taket).'], cap)) : L(['Earned while away (up to {0} h).', 'Tjänat medan du var borta (upp till {0} h).'], cap), r.w), r.x, y + 30, { color: a.capped && cap < 8 ? '#c8503e' : C.ink2 });
      y += 48;
    }
    if (news.length) { text(c, L(['In your park:', 'I din park:']), r.x, y, { big: true }); y += 14; }
    news.forEach(([ic, t]) => { icon(c, ic, r.x, y - 3); text(c, fit(t, r.w - 22), r.x + 20, y + 1, { color: C.ink }); y += 16; });
    if (!a.cash) { button(c, r.x + r.w / 2 - 50, r.y + r.h - 22, 100, 22, L(['Great!', 'Toppen!']), () => M.hide(), { color: 'green', name: 'offline_ok' }); return; }
    // rapport 2 (r2p4): dubbla det parken tjänade för 10 bärnsten. Räcker inte bärnstenen öppnas butiken.
    const S0 = S();
    button(c, r.x + r.w / 2 - 112, r.y + r.h - 26, 108, 27, L(['Collect', 'Hämta']), () => { if (a.tagen) return; a.tagen = true; sim().give({ cash: a.cash }); play('cash'); M.hide(); }, { color: 'yellow', icon: 'coin', name: 'offline_ok' });
    button(c, r.x + r.w / 2 + 4, r.y + r.h - 26, 108, 27, L(['Double', 'Dubbla']) + ' · ' + DUBBLA_BORTA, () => {
      if (a.tagen) return;
      if (S0.amber < DUBBLA_BORTA) { G.toast(L(['Not enough amber', 'För lite bärnsten'])); G.st8('dubbla_borta_saknas'); window.balans8?.valutaSlut(); M.show('shop'); return; }
      a.tagen = true; S0.amber -= DUBBLA_BORTA; sim().give({ cash: a.cash * 2 }); play('cash'); G.st8('dubbla_borta', { mynt: a.cash }); M.hide();
      G.reward({ cash: a.cash * 2 }, L(['Doubled!', 'Dubblat!']), L(['Welcome back!', 'Välkommen tillbaka!']));
    }, { color: 'green', icon: 'amber', sub: amberIPengar(DUBBLA_BORTA), name: 'offline_dubbla' });
  };
  // vinterparken: en gång per vinter, när guiden är klar
  DRAW.vinter = (c) => {
    const fp = frostSyns();
    const r = box(c, 300, fp ? 156 : 124, L(['Winter has come to the park!', 'Vintern har kommit till parken!']), null);
    if (fp) frostRad(c, r.x, r.y + 68, r.w, 'vinterrutan');
    const rows = [
      ['xmas', L(['Build the Winter Market under Shops – it sells hot cocoa.', 'Bygg Julmarknaden under Butiker – den säljer varm choklad.'])],
      [null, L(['The Winter Egg in the egg shop always hatches a frost mutant.', 'Vinterägget i äggbutiken kläcker alltid en frostmutant.'])],
      ['calendar', L(['Until 6 January. What you build and hatch stays.', 'Till 6 januari. Det du bygger och kläcker finns kvar.'])],
    ];
    rows.forEach(([ic, t], i) => { const y = r.y + 2 + i * 22; if (ic) icon(c, ic, r.x, y); else img(c, eggCanvas('winter', {}), r.x, y - 3); para(c, t, r.x + 22, y + 1, r.w - 22, { color: C.ink }); });
    button(c, r.x, r.y + r.h - 22, 110, 22, L(['Later', 'Senare']), () => M.hide(), { name: 'vinter_ok' });
    button(c, r.x + r.w - 140, r.y + r.h - 22, 140, 22, L(['See the Winter Egg', 'Visa vinterägget']), () => { M.hide(); G.openShop('eggs'); }, { color: 'green', icon: 'egg', name: 'vinter_agg' });
  };
  // Vulkanveckan (rapport 2, r2s2)
  DRAW.eld = (c) => {
    const r = box(c, 300, 124, L(['Volcano Week in the park!', 'Vulkanveckan i parken!']), null);
    const rows = [
      [null, L(['The Fire Egg in the egg shop hatches a rare or better dinosaur.', 'Eldägget i äggbutiken kläcker en sällsynt eller bättre dinosaurie.'])],
      ['star', L(['Sometimes it is Ember Crest, whose crest glows like fire.', 'Ibland blir det Glödkam, vars kam lyser som eld.'])],
      ['calendar', L(['Until 18 January. What you hatch stays.', 'Till 18 januari. Det du kläcker finns kvar.'])],
    ];
    rows.forEach(([ic, t], i) => { const y = r.y + 2 + i * 22; if (ic) icon(c, ic, r.x, y); else img(c, eggCanvas('fire', {}), r.x, y - 3); para(c, t, r.x + 22, y + 1, r.w - 22, { color: C.ink }); });
    button(c, r.x, r.y + r.h - 22, 110, 22, L(['Later', 'Senare']), () => M.hide(), { name: 'eld_ok' });
    button(c, r.x + r.w - 140, r.y + r.h - 22, 140, 22, L(['See the Fire Egg', 'Visa eldägget']), () => { M.hide(); G.openShop('eggs'); }, { color: 'green', icon: 'egg', name: 'eld_agg' });
  };
  DRAW.starter = (c) => {
    const p = PRODUCTS.starter;
    const r = box(c, 300, 140, L(['Special offer', 'Specialerbjudande']));
    img(c, eggCanvas('trike', {}), r.x, r.y + 4);
    text(c, L(p.n), r.x + 24, r.y + 4, { big: true });
    para(c, L(p.d), r.x + 24, r.y + 18, r.w - 24);
    text(c, L(['Only once – much more than anything else in the shop.', 'Bara en gång – mycket mer värt än allt annat i butiken.']), r.x, r.y + 52, { color: C.ink2 });
    shopBtn(c, 'starter', r.x + r.w - 100, r.y + r.h - 24, 100, 22, 'erbjudande_start');
    button(c, r.x, r.y + r.h - 24, 90, 22, L(['Later', 'Senare']), () => M.hide());
  };

  // vänner (samspelet) ritas av samspel.js
  DRAW.friends = (c) => { if (G.drawFriends) G.drawFriends(c, box); else { const r = box(c, 300, 120, L(['Play together', 'Spela ihop'])); text(c, L(['Loading…', 'Laddar …']), r.x, r.y); } };

  return M;
}

// ========== STARTSKÄRMEN ==========
export function makeStart(G) {
  const sc = { name: 'start', t: 0 };
  sc.draw = (ctx, dt, layers) => {
    sc.t += dt;
    // parken lever i bakgrunden
    if (G.demo) {
      G.demo.sim.update(dt);
      layers.world(G.demo.cam, (c) => { const cm = G.demo.cam; cm.dir ||= 1; cm.x += dt * 5 * cm.dir; const mx = 48 * 16 - ui.W; if (cm.x > mx) { cm.x = mx; cm.dir = -1; } if (cm.x < 0) { cm.x = 0; cm.dir = 1; } drawWorldRef(c, G.demo, sc.t); });
    }
    layers.ui((c) => {
      c.fillStyle = 'rgba(42,28,30,0.35)'; c.fillRect(0, 0, ui.W, ui.H);
      const lg = logo();
      const z = 1;
      if (lg) c.drawImage(lg, (ui.W - lg.width * z) >> 1, 10, lg.width * z, lg.height * z);
      const bw = 150, x = (ui.W - bw) >> 1, y = Math.max(80, 18 + (lg ? lg.height * z : 40));
      button(c, x, y, bw, 30, L(['Play', 'Spela']), () => G.play(), { color: 'green', big: true, icon: 'play', name: 'start_play' });
      // före guiden: bara Inställningar (språk och ljud), så att Gåva-pricken inte drar iväg en ny spelare (rapportens del 8)
      const all = [['gift', () => { G.play(); G.menus.show('daily'); }, { dot: giftReady() }], ['shop', () => { G.play(); G.openShop(); }], ['friends', () => { G.play(); G.menus.show('friends'); }], ['settings', () => { G.play(); G.menus.show('settings'); }], ['more', () => { G.play(); G.menus.show('more'); }]];
      const sb = 26, row = G.guide?.isDone?.() ? all : all.filter(([ic]) => ic === 'settings');
      const rx = (ui.W - row.length * (sb + 6) + 6) >> 1;
      row.forEach(([ic, f, o], i) => iconButton(c, rx + i * (sb + 6), y + 38, sb, ic, f, o || {}));
      text(c, `v${VERSION} · 8bitcat`, ui.W - ui.safeR - 4, ui.H - 9, { align: 'right', color: '#e0c890' });
    });
  };
  return sc;
}
let drawWorldRef = () => {};
export function setStartRenderer(f) { drawWorldRef = f; }
