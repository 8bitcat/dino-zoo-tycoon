// Simuleringen: gäster, dinosaurier, personal, ekonomi, avel, kläckning, forskning, nivåer och mål.
// Allt som spelaren gör går genom sim.act(namn, ...args), så att en vän i samspelet kan skicka samma handlingar.
// Sparfilen (s) innehåller bara det som ska sparas. Gäster och vandrare finns bara i minnet.
import { makeDig } from './utgravning.js';
import { vip, vipBonus } from './uppdrag.js';
import {
  SPECIES, RARITY, RARITIES, NORMAL_SPECIES, FOODS, BIOMES, BUILD, FENCES, STAFF, RESEARCH, GOALS, MUTATIONS, MUT_IDS,
  EGG_SHOP, WINTER_RAPTOR, EMBER_CHANCE, BOK_BARNSTEN, SPECIES_IDS, xpFor, MAX_LEVEL, START_LAND, DAILY,
} from './data.js';
import { vinterNu } from './vinter.js';
import { eventNu } from './eld.js';
import {
  T, TS, idx, inMap, newMap, rebuild, Wof, findPath, objSpots, encSpots, canPlace, addObj, removeObj, canEnclose, addEnc,
  removeEnc, interior, encAt, objAt, buyablePlots, nextLandCost, plotRect, plotOf, plotBuyable, TER_CODE, isWalk, fenceUpgradeCost,
} from './world.js';

export const DAY_SEC = 150;          // en parkdag i sekunder
const rnd = Math.random;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ---------- ny sparfil ----------
export function newSave() {
  const s = {
    v: 1, cash: 6000, amber: 20, xp: 0, lvl: 1, day: 1, dayT: 0, entry: 12,
    dinos: [], eggs: [], incub: [null], staff: [], litter: [],
    research: { done: [], rp: 0 },
    dietKnown: {}, dietWrong: {}, seen: {},
    goalIdx: 0, goalDone: false,
    stats: { hatched: 0, nestEggs: 0, guestsTotal: 0, guestsNow: 0, rating: 1, incomeDay: 0, costDay: 0, lastIncome: 0, lastCost: 0 },
    daily: { last: null, idx: 0, streak: 0 },
    guide: 0, lastSeen: Date.now(), created: Date.now(),
  };
  newMap(s);
  // två startägg (hane och hona), så att avel är möjlig från början
  s.eggs.push({ id: 'e1', kind: 'proto', sure: true, sex: 'f', fast: true }, { id: 'e2', kind: 'proto', sure: true, sex: 'm', min: 1 });
  s.nextEgg = 3;
  return s;
}
export function fixSave(s) {
  s.litter ||= []; s.seen ||= {}; s.dietKnown ||= {}; s.dietWrong ||= {}; s.stats ||= {};
  s.daily ||= { last: null, idx: 0, streak: 0 };
  // kiosknivåerna blev billigare 24 dec 2026: äldre kiosker får det de verkligen kostade noterat, så att rivningen ger lika mycket tillbaka som förut
  for (const o of s.objs || []) if (o.lagt == null && (o.lvl || 1) > 1 && BUILD[o.k]?.sell) { o.lagt = 0; for (let l = 1; l < o.lvl; l++) o.lagt += gammalNiva(o.k, l); }
  rebuild(s);
  return s;
}

// ---------- hjälp ----------
export const incubCount = (s, owns) => 1 + (s.research.done.includes('r_incub') ? 1 : 0) + (s.research.done.includes('r_incub2') ? 1 : 0) + (owns('klackare') ? 1 : 0) + (owns('allt') ? 1 : 0);
export const dinoAppeal = (d) => RARITY[SPECIES[d.sp].rar].appeal * (d.mut ? MUTATIONS[d.mut].appeal : 1) * (d.grow < 1 ? 1.2 : 1);
export const encDinos = (s, e) => s.dinos.filter((d) => d.enc === e.id);
export const isAdult = (d) => d.grow >= 1;
// hur länge parken tjänar pengar medan spelet är stängt: 2 h, 4 h med en nattvakt, 8 h med två (rapport 2, r2s3)
export const offlineCapH = (s) => { const n = (s.staff || []).filter((p) => p.role === 'guard').length; return n >= 2 ? 8 : n === 1 ? 4 : 2; };
// Borta tjänar parken 3,5 % av det gästerna betalar när spelet är öppet, efter löner (balansrundan 22 dec 2026: med 50 % gav
// bortavaron 23 gånger mer än spelandet, och pengarna tog aldrig slut efter dag 2)
export const BORTA_ANDEL = 0.035;
// bärnsten för att hoppa över en väntan: 1 per minut för korta tider, med mängdrabatt på långa (10 min = 6, 30 min = 11)
export const speedCost = (ms) => { const m = ms / 60000; return Math.max(1, Math.min(Math.ceil(m), Math.ceil(Math.pow(m, 0.7)))); };
// det första hoppet i kläckeriet är gratis (efter guidens första kläckning), så att spelaren ser vad bärnsten gör
export const hatchNowCost = (s, ms) => (!s.hoppat && s.stats.hatched >= 1 ? 0 : speedCost(ms));
// avelsparet i boet: en hane och en hona av arten, helst mutanter (rapportens del 30)
export function breedPair(list) {
  const best = (sex) => list.filter((d) => d.sex === sex).sort((a, b) => (b.mut ? 1 : 0) - (a.mut ? 1 : 0))[0];
  const m = best('m'), f = best('f'); return m && f ? [m, f] : null;
}
// chansen till mutantägg: 10 % med Mutationslabbet; med Mutantavel 25 % om en förälder är mutant och 50 % om båda är
export function nestMut(s, pair) {
  if (!s.research.done.includes('r_mutant') || !pair) return 0;
  const n = pair.filter((d) => d.mut).length;
  return !s.research.done.includes('r_mutavel') || !n ? 0.1 : n >= 2 ? 0.5 : 0.25;
}
export const knows = (s, sp, food) => (s.dietKnown[sp] || []).includes(food);
export const wrongKnown = (s, sp, food) => (s.dietWrong[sp] || []).includes(food);
export function dinoName(sp) {
  const N = ['Pip', 'Rex', 'Moss', 'Tuss', 'Kiki', 'Bo', 'Sol', 'Lava', 'Nova', 'Rolf', 'Mix', 'Dot', 'Ziggy', 'Fern', 'Bubba', 'Lu', 'Kofta', 'Momo', 'Taco', 'Ebba', 'Gus', 'Pebble', 'Juno', 'Stomp', 'Yoyo', 'Nugget', 'Saga', 'Otto'];
  return pick(N);
}

// kioskernas nivåer: 1–3 som förut, 4–25 kom i balansrundan 22 dec 2026 så att mynten har något att gå till hela vägen.
// 24 dec 2026: 26–60, och från nivå 13 blir varje nivå 5 % dyrare i stället för 22 %, så att det finns något att köpa även efter dag 26
export const KIOSK_MAX = 60;
const kioskNiva = (k, l, v) => (l < 3 ? Math.round(BUILD[k].cost * (l === 1 ? 1.5 : 3)) : Math.round((BUILD[k].cost * 3 * v) / 50) * 50);
const gammalNiva = (k, l) => kioskNiva(k, l, Math.pow(1.22, l - 2));
const kioskPris = (k, lvl) => BUILD[k].price * (1 + 0.25 * Math.min(2, lvl - 1)) + Math.max(1, Math.round(BUILD[k].price * 0.08)) * Math.max(0, lvl - 3);
export const kioskSteg = (k, lvl) => Math.round((kioskPris(k, lvl + 1) / kioskPris(k, lvl) - 1) * 100);   // så många procent höjer nästa nivå priset
const kioskKo = (lvl) => 4 + 2 * Math.min(2, lvl - 1) + Math.max(0, lvl - 3);

// ---------- simuleringen ----------
export function makeSim(s, hooks = {}) {
  const owns = hooks.owns || (() => false);
  const intakt = (v) => (owns('dubbel') ? v * 2 : v);   // köpet Dubbel intäkt (rapportens del 39): gästen betalar samma, parken får dubbelt
  const emit = (ev, a) => hooks.on?.(ev, a);
  const sound = (k) => hooks.sound?.(k);
  // små läten (Carl 16 dec): artens storlek väljer lätet; sound.js spärrar så att bara ett djur i taget hörs
  const dinoLjud = (sp, d) => { if (sp.size >= 4 && d) return vral(d, 'dinoL'); sound(sp.size >= 4 ? 'dinoL' : sp.size === 3 ? 'dinoM' : 'dinoS'); };
  // vrålet syns (rapport 2, r2a9): en stor dinosaurie lyfter huvudet och gapar, gäster nära hägnet hoppar till
  const vral = (d, ljud) => {
    d.st = 'roar'; d.stT = 1.3; sound(ljud);
    for (const g of guests) if (g.st !== 'hide' && Math.hypot(g.x - d.x, g.y - d.y) < 96) { g.hopp = 0.5; if (rnd() < 0.6) bubble(g, 'exclaim', 1.4); }
  };
  const L2 = (p, ...a) => (hooks.L ? hooks.L(p, ...a) : p[0]);
  const guests = [], walkers = [], shows = [];
  let showId = 1;
  let gid = 1, spawnT = 0, envT = 0, secT = 0, rateT = 0, vipT = 2;
  const env = new Map();       // inhägnadens id → { app, stats per art }
  // regnskuren (Carl 16 dec): bara i ens egen park (hooks.regnOk), inte på startskärmen eller hos en vän. Finns bara i minnet.
  const REGN_SEK = 45, REGN_FORST = 90, REGN_MELLAN = [240, 480];
  const regn = { pa: false, kvar: 0, nasta: REGN_FORST + rnd() * 60, styrka: 0, antal: 0 };
  const sim = { s, guests, walkers, env, speed: 1, paused: false, regn };
  sim.vral = vral;   // för film och prov
  // träsk- och kustdinosaurier tycker om regnet
  const regnGlad = (sp) => regn.pa && (sp.biome === 'swamp' || sp.biome === 'coast');

  // ---------- ekonomi ----------
  // gava = belöningar, köp, försäljning och bortapengar: räknas i dagens intäkt men inte i vad parken tjänar när man är borta
  function earn(n, x, y, gava) { s.cash += n; s.stats.incomeDay += n; if (!gava) s.stats.driftDay = (s.stats.driftDay || 0) + n; s.stats.earned = (s.stats.earned || 0) + n; if (x != null) emit('pop', { x, y, t: '+' + Math.round(n), c: 'coin' }); }
  // kioskernas nivå och pris (rapportens del 27): nivå 2–3 höjer priset 25 % per nivå utan att fler går förbi,
  // pris −2…+2 steg om 20 %. Intäkten räknas per kiosk och speldag.
  const shopPrice = (o) => Math.max(1, Math.round(kioskPris(o.k, o.lvl || 1) * (1 + 0.2 * (o.step || 0))));
  // bättre kiosker lockar gäster som har mer med sig att handla för: +0,6 % per nivå över 3, i hela parken (högst +200 %)
  const planbok = () => 1 + Math.min(2, 0.006 * s.objs.reduce((n, o) => n + (BUILD[o.k]?.sell ? Math.max(0, (o.lvl || 1) - 3) : 0), 0));
  // över nivå 3 betalar en gäst med lite pengar det den har, så att en högre nivå aldrig kostar en gäst
  const betalar = (o, g) => { const p = shopPrice(o); return (o.lvl || 1) > 3 && g.money < p ? Math.max(shopPrice({ ...o, lvl: 3 }), Math.floor(g.money)) : p; };
  sim.shopPrice = shopPrice;
  sim.intakt = intakt;
  function shopInk(o, n) { o.ink ||= { idag: 0, kidag: 0, igar: 0, kigar: 0 }; o.ink.idag += n; o.ink.kidag++; }
  sim.shopUpCost = (o) => { const l = o.lvl || 1; return l >= KIOSK_MAX ? 0 : kioskNiva(o.k, l, Math.pow(1.22, Math.min(l, 12) - 2) * Math.pow(1.05, Math.max(0, l - 12))); };
  // rivning ger 40 % tillbaka, även av det som lagts på kioskens nivåer
  sim.rivPengar = (o) => Math.round(((BUILD[o.k].cost || 0) + (o.lagt || 0)) * 0.4);
  function spend(n) { if (s.cash < n) return false; s.cash -= n; s.stats.costDay += n; return true; }
  function addXp(n) {
    if (s.lvl >= MAX_LEVEL) return;
    s.xp += n;
    while (s.lvl < MAX_LEVEL && s.xp >= xpFor(s.lvl)) { s.xp -= xpFor(s.lvl); s.lvl++; emit('level', s.lvl); }
  }
  sim.addXp = addXp;

  // ---------- inhägnadernas miljö (en gång i sekunden) ----------
  function computeEnv() {
    env.clear();
    for (const e of s.encs) {
      const ins = interior(e), area = ins.w * ins.h;
      const ter = { grass: 0, path: 0, water: 0, sand: 0, mud: 0, rock: 0 };
      for (let y = ins.y; y < ins.y + ins.h; y++) for (let x = ins.x; x < ins.x + ins.w; x++) { const t = s.tiles[idx(x, y)]; ter[['grass', 'path', 'water', 'sand', 'mud', 'rock'][t]]++; }
      const decs = s.objs.filter((o) => o.enc === e.id);
      const ds = encDinos(s, e);
      const need = ds.reduce((a, d) => a + Math.pow(SPECIES[d.sp].size, 1.3) * 2.5 * (isAdult(d) ? 1 : 0.5), 0);
      const free = area - decs.filter((o) => !['trough', 'nest', 'fern', 'flowers'].includes(o.k)).length * 0.5;
      const space = need ? clamp(free / need) : 1;
      const per = {};
      for (const d of ds) {
        const sp = SPECIES[d.sp];
        if (per[d.sp]) continue;
        const B = BIOMES[sp.biome];
        const match = B.ter.reduce((a, t) => a + ter[t], 0) / area;
        const decB = Math.min(0.3, decs.filter((o) => B.dec.includes(o.k)).length * 0.06);
        const biome = clamp(match * 0.85 + decB + 0.1);
        const same = ds.filter((x) => x.sp === d.sp).length;
        const social = sp.social === 'herd' ? (same >= 3 ? 1 : same === 2 ? 0.65 : 0.3) : sp.social === 'pack' ? (same >= 2 ? 1 : 0.45) : sp.social === 'pair' ? (same <= 2 ? 1 : 0.5) : (same === 1 ? 1 : same === 2 ? 0.7 : 0.35);
        let compat = 1, fear = false, anger = false;
        for (const o of ds) {
          if (o.sp === d.sp) continue;
          const os = SPECIES[o.sp];
          if (sp.kind !== 'carn' && os.kind === 'carn' && os.size >= sp.size - 1) { compat = Math.min(compat, 0.15); fear = true; }
          if (sp.kind === 'carn' && os.kind === 'carn') { compat = Math.min(compat, 0.35); anger = true; }
        }
        const fenceOk = e.fence >= sp.fence;
        per[d.sp] = { biome, social, compat, space, fear, anger, fenceOk, same };
      }
      const app = ds.reduce((a, d) => a + dinoAppeal(d) * (0.4 + 0.6 * d.happy), 0);
      env.set(e.id, { per, app, area, ter, space, n: ds.length, trough: decs.find((o) => o.k === 'trough'), nest: decs.find((o) => o.k === 'nest' && !o.egg) });
    }
  }
  sim.computeEnv = computeEnv;
  // dinosauriens trivsel och vad som drar ner den (visas i panelen)
  function dinoNeeds(d) {
    const E = env.get(d.enc), p = E?.per[d.sp];
    if (!p) return { food: 1 - d.hunger, biome: 0, social: 0, compat: 1, space: 0, target: 0.2 };
    const food = clamp(1 - d.hunger * 1.15);
    const target = clamp(0.3 * food + 0.25 * p.biome + 0.15 * p.space + 0.15 * p.social + 0.15 * p.compat + (regnGlad(SPECIES[d.sp]) ? 0.2 * regn.styrka : 0));
    return { food, biome: p.biome, social: p.social, compat: p.compat, space: p.space, target, fear: p.fear, anger: p.anger, regn: regnGlad(SPECIES[d.sp]) };
  }
  sim.dinoNeeds = dinoNeeds;

  // ---------- dinosaurierna ----------
  // gångytan: dras in med halva dinons bredd (och lite mer upptill, där huvudet sticker upp), så att horn och huvud
  // inte går genom staketet (rapportens del 16). d saknas → den gamla ytan.
  function encRect(e, d) {
    const i = interior(e);
    const sz = d ? SPECIES[d.sp].size * (d.grow < 1 ? 0.6 + 0.4 * d.grow : 1) : 0;
    const hw = 4 + sz * 4.5, top = 6 + sz * 2.5;
    const r = { x0: i.x * TS + hw, y0: i.y * TS + top, x1: (i.x + i.w) * TS - hw, y1: (i.y + i.h) * TS - 2 };
    if (r.x0 > r.x1) r.x0 = r.x1 = (r.x0 + r.x1) / 2;
    if (r.y0 > r.y1) r.y0 = r.y1 = (r.y0 + r.y1) / 2;
    return r;
  }
  const clampIn = (r, x, y) => [Math.max(r.x0, Math.min(r.x1, x)), Math.max(r.y0, Math.min(r.y1, y))];
  // hur nära två dinosaurier får stå innan de ritas ovanpå varandra (ungefär en kroppsbredd), rapport 2 r2a4
  const bodyGap = (a, b) => 6 + 4 * Math.max(SPECIES[a.sp].size * (a.grow < 1 ? 0.6 : 1), SPECIES[b.sp].size * (b.grow < 1 ? 0.6 : 1));
  const crowded = (d, x, y) => s.dinos.some((o) => o !== d && o.enc === d.enc && !o.loose && (Math.hypot(o.x - x, (o.y - y) * 1.6) < bodyGap(d, o) || (o.st === 'walk' && Math.hypot(o.tx - x, (o.ty - y) * 1.6) < bodyGap(d, o))));
  function randomSpot(e) {
    const r = encRect(e, d0);
    let fall = null;
    const sp = d0 && SPECIES[d0.sp];
    for (let k = 0; k < 14; k++) {
      const x = r.x0 + rnd() * (r.x1 - r.x0), y = r.y0 + rnd() * (r.y1 - r.y0);
      const t = s.tiles[idx(Math.floor(x / TS), Math.floor(y / TS))];
      // havsödlorna (r2s5) simmar bara i vattnet; de andra går helst på land
      const ok = sp?.sea ? t === T.WATER : (t !== T.WATER || (sp && (sp.biome === 'coast' || sp.biome === 'swamp')));
      if (ok) { if (!d0 || !crowded(d0, x, y)) return [x, y]; fall ||= [x, y]; }
    }
    if (fall) return fall;
    if (sp?.sea) { const w = vattenRuta(e); if (w) return clampIn(r, (w[0] + 0.2 + rnd() * 0.6) * TS, (w[1] + 0.4 + rnd() * 0.5) * TS); }
    return [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
  }
  // en slumpad vattenruta inne i inhägnaden (för havsödlorna när slumpen inte träffar vatten)
  function vattenRuta(e) {
    const i = interior(e), w = [];
    for (let y = i.y; y < i.y + i.h; y++) for (let x = i.x; x < i.x + i.w; x++) if (s.tiles[idx(x, y)] === T.WATER) w.push([x, y]);
    return w.length ? w[(rnd() * w.length) | 0] : null;
  }
  let d0 = null, mor = null;
  function bubble(o, e, t = 2.2) { o.bub = { e, t }; }
  // ett par (hane + hona av samma art i samma inhägnad): hjärtbubbla och en lapp, en gång när de flyttar ihop och en när båda är vuxna
  function checkPair(e) {
    if (!e) return;
    const ds = encDinos(s, e), bySp = {};
    for (const d of ds) (bySp[d.sp] ||= []).push(d);
    for (const [sp, list] of Object.entries(bySp)) {
      const m = list.find((d) => d.sex === 'm'), f = list.find((d) => d.sex === 'f');
      if (!m || !f) continue;
      const adult = isAdult(m) && isAdult(f), lv = adult ? 2 : 1;
      e.pair ||= {};
      if ((e.pair[sp] || 0) >= lv) continue;
      e.pair[sp] = lv;
      bubble(m, 'heart', 4); bubble(f, 'heart', 4);
      emit('pair', { e, sp, adult, nest: s.objs.some((o) => o.k === 'nest' && o.enc === e.id) });
    }
  }
  // ---------- rymningslarmet (rapportens del 25) ----------
  // En vuxen dinosaurie bakom för svagt staket, eller en olycklig köttätare eller stor art, tar sig ut genom grinden.
  // Gästerna nära den flyr. Spelaren trycker på dinon för att fånga den; en djurskötare fångar den efter 25 s, och
  // utan djurskötare går den tillbaka själv efter 90 s. Högst en åt gången och sedan 8 minuters paus.
  let escT = 120 + rnd() * 120;
  function stepEscape(dt) {
    if (s.dinos.some((d) => d.loose) || !hooks.escOk?.()) return;
    escT -= dt; if (escT > 0) return;
    escT = 60 + rnd() * 90;
    if (s.escCool && Date.now() < s.escCool) return;
    const cand = s.dinos.filter((d) => {
      const e = d.enc && s.encs.find((x) => x.id === d.enc), sp = SPECIES[d.sp];
      return e && isAdult(d) && !sp.sea && (e.fence < sp.fence || (d.happy < 0.3 && (sp.kind === 'carn' || sp.size >= 3)));
    });
    if (cand.length && rnd() < 0.5) escape(cand[(rnd() * cand.length) | 0]);
  }
  function escape(d) {
    const e = s.encs.find((x) => x.id === d.enc); if (!e) return;
    const gx = e.gate ? (e.gate.ox + 0.5) * TS : (e.x + e.w / 2) * TS, gy = e.gate ? (e.gate.oy + 0.5) * TS + 4 : (e.y + e.h) * TS + 8;
    d.loose = { t: 0 }; d.x = gx; d.y = gy; d.st = 'walk'; d.tx = gx; d.ty = gy + 1; d.fast = 1.3;
    bubble(d, 'exclaim', 3); s.escCool = Date.now() + 8 * 60 * 1000; sound('fel');
    emit('escape', d);
  }
  function catchDino(d, by) {
    const e = s.encs.find((x) => x.id === d.enc);
    d.loose = null; d.fast = 1;
    if (e) { d0 = d; const [x, y] = randomSpot(e); d0 = null; d.x = x; d.y = y; }
    d.st = 'idle'; d.stT = 2; bubble(d, by === 'player' ? 'heart' : 'sad', 2);
    if (by === 'player') addXp(5);
    emit('caught', { d, by });
  }
  sim.escape = (id) => { const d = s.dinos.find((q) => q.id === id); if (d && !d.loose) escape(d); };
  function stepLoose(d, dt, sp) {
    d.loose.t += dt;
    if (d.loose.t > 25 && s.staff.some((p) => p.role === 'keeper')) { catchDino(d, 'keeper'); return; }
    if (d.loose.t > 90) { catchDino(d, 'self'); return; }
    const dx = d.tx - d.x, dy = d.ty - d.y, dist = Math.hypot(dx, dy);
    if (dist < 2) {
      // nytt mål en bit bort, på kartan och utanför inhägnaderna
      for (let k = 0; k < 8; k++) {
        const tx = d.x + (rnd() - 0.5) * 140, ty = d.y + (rnd() - 0.5) * 100, cx = Math.floor(tx / TS), cy = Math.floor(ty / TS);
        if (inMap(cx, cy) && !encAt(s, cx, cy)) { d.tx = tx; d.ty = ty; break; }
      }
      d.st = 'walk';
    } else { const v = (8 + sp.size * 2.5) * 1.3; d.x += dx / dist * v * dt; d.y += dy / dist * v * dt; if (Math.abs(dx) > 0.5) d.dir = dx > 0 ? 1 : -1; }
    // gästerna nära flyr
    for (const g of guests) {
      if (Math.abs(g.x - d.x) < 40 && Math.abs(g.y - d.y) < 30 && !(g.panik > 0)) {
        g.panik = 4; g.happy = clamp(g.happy - 0.05); bubble(g, 'fear', 2);
        if (g.st !== 'walk' && !g.skydd) { g.t = 0; chooseGoal(g); }
      }
    }
  }
  function updateDino(d, dt) {
    const e = s.encs.find((x) => x.id === d.enc);
    if (!e) return;
    const sp = SPECIES[d.sp];
    if (d.loose) { if (d.bub) { d.bub.t -= dt; if (d.bub.t <= 0) d.bub = null; } stepLoose(d, dt, sp); return; }
    d.t = (d.t || 0) + dt;
    d.hunger = clamp(d.hunger + dt / (DAY_SEC * 0.9) * (0.6 + sp.size * 0.15));
    if (d.grow < 1) { d.grow = Math.min(1, d.grow + dt / (DAY_SEC * 2)); if (d.grow >= 1) { emit('grown', d); checkPair(e); } }
    const N = dinoNeeds(d);
    d.happy += (N.target - d.happy) * Math.min(1, dt * 0.08);
    if (d.bub) { d.bub.t -= dt; if (d.bub.t <= 0) d.bub = null; }
    d.st ||= 'wander';
    d.stT = (d.stT || 0) - dt;
    const E = env.get(e.id);
    // besluta
    if (d.stT <= 0 && d.st !== 'walk') {
      d0 = d;
      const tr = E?.trough;
      if (d.hunger > 0.45 && tr && tr.amt > 0 && !(d.sniffed === tr.food && d.sniffT > 0)) {
        // vid tråget: lite olika platser, så att två dinosaurier inte ritas ovanpå varandra
        d.goal = 'trough'; d.st = 'walk'; [d.tx, d.ty] = clampIn(encRect(e, d), (tr.x + 0.5) * TS + (rnd() < 0.5 ? -1 : 1) * (3 + rnd() * 9), (tr.y + 1) * TS + 2 + rnd() * 5);
      } else if (d.hunger > 0.75 && rnd() < 0.5) { bubble(d, 'hungry'); d.st = 'idle'; d.stT = 2; if (rnd() < 0.4) dinoLjud(sp, d); }
      // en unge går efter en vuxen av sin art (helst honan) och lägger sig bredvid när den sover (rapport 2, r2a6)
      else if (d.grow < 1 && !N.fear && (mor = s.dinos.find((o) => o !== d && o.enc === d.enc && o.sp === d.sp && o.grow >= 1 && !o.loose && o.sex === 'f') || s.dinos.find((o) => o !== d && o.enc === d.enc && o.sp === d.sp && o.grow >= 1 && !o.loose)) && rnd() < 0.75) {
        const bak = -(mor.dir || 1) * (6 + sp.size * 2), sov = mor.st === 'sleep';
        [d.tx, d.ty] = clampIn(encRect(e, d), mor.x + bak, mor.y + (sov ? 3 : 1 + rnd() * 3));
        d.goal = sov ? 'morSov' : 'mor'; d.st = 'walk'; d.fast = Math.hypot(d.tx - d.x, d.ty - d.y) > 30 ? 1.4 : 1; d.mor = mor.id;
        if (!sov && rnd() < 0.15) bubble(d, 'heart', 1.4);
      }
      else if (N.fear && rnd() < 0.5) { bubble(d, 'fear'); const [x, y] = randomSpot(e); d.goal = 'flee'; d.st = 'walk'; d.tx = x; d.ty = y; d.fast = 1.8; }
      else if (N.regn && rnd() < 0.3) { d.st = 'happy'; d.stT = 1.4; bubble(d, 'heart'); if (rnd() < 0.4) dinoLjud(sp, d); }   // plaskar glatt i regnet
      else if (N.anger && rnd() < 0.35) { bubble(d, 'angry'); d.st = 'happy'; d.stT = 1.2; if (sp.size >= 4 && rnd() < 0.5) vral(d, 'roar'); else if (rnd() < 0.5) dinoLjud(sp, d); }
      else if (d.happy > 0.82 && rnd() < 0.18) { d.st = 'happy'; d.stT = 1.4; if (rnd() < 0.4) bubble(d, 'heart'); if (rnd() < 0.5) dinoLjud(sp, d); }
      else if (rnd() < 0.12 && d.happy > 0.5) { d.st = 'sleep'; d.stT = 6 + rnd() * 6; bubble(d, 'zzz', 3); }
      else if (rnd() < 0.55) { const [x, y] = randomSpot(e); d.goal = null; d.st = 'walk'; d.tx = x; d.ty = y; d.fast = 1; }
      else { d.st = 'idle'; d.stT = 1.5 + rnd() * 3; if (rnd() < 0.15) dinoLjud(sp, d); }
      d0 = null;
    }
    if (d.st === 'walk') {
      const dx = d.tx - d.x, dy = d.ty - d.y, dist = Math.hypot(dx, dy);
      const v = (8 + sp.size * 2.5) * (d.grow < 1 ? 0.8 : 1) * (d.fast || 1);
      if (dist < 1.5) {
        d.st = 'idle'; d.stT = d.goal === 'mor' ? 0.3 + rnd() * 0.8 : 0.5 + rnd() * 2;
        if (d.goal === 'trough') arriveTrough(d, E?.trough);
        else if (d.goal === 'morSov') { const m = s.dinos.find((o) => o.id === d.mor); if (m?.st === 'sleep') { d.st = 'sleep'; d.stT = Math.max(2, m.stT); d.dir = m.dir; bubble(d, 'zzz', 3); } }
      } else { d.x += dx / dist * v * dt; d.y += dy / dist * v * dt; if (Math.abs(dx) > 0.5) d.dir = dx > 0 ? 1 : -1; }
    }
    if (d.sniffT > 0) d.sniffT -= dt;
    // står den ovanpå en annan dinosaurie (vilar, äter inte): gå undan en bit (rapport 2, r2a4)
    if (d.st !== 'walk' && d.st !== 'eat' && (d.sepT = (d.sepT || 0) - dt) <= 0) {
      d.sepT = 0.6 + rnd() * 0.6;
      // (en unge och dess mamma får stå nära varandra)
      const o = s.dinos.find((q) => q !== d && q.enc === d.enc && !q.loose && q.st !== 'walk' && q.id < d.id && d.mor !== q.id && q.mor !== d.id && Math.hypot(q.x - d.x, (q.y - d.y) * 1.6) < bodyGap(d, q) * 0.8);
      if (o) { d0 = d; const [x, y] = randomSpot(e); d0 = null; d.goal = null; d.st = 'walk'; d.tx = x; d.ty = y; d.fast = 1; }
    }
  }
  function arriveTrough(d, tr) {
    if (!tr || tr.amt <= 0) return;
    const sp = SPECIES[d.sp];
    if (sp.diet.includes(tr.food)) {
      d.st = 'eat'; d.stT = 3; tr.amt = Math.max(0, tr.amt - 1); d.hunger = Math.max(0, d.hunger - 0.7);
      sound('chew');
      if (!knows(s, d.sp, tr.food)) { (s.dietKnown[d.sp] ||= []).push(tr.food); emit('diet', { sp: d.sp, food: tr.food, ok: true }); addXp(10); }
      bubble(d, 'heart', 1.6);
    } else {
      d.st = 'sniff'; d.stT = 1.6; d.sniffed = tr.food; d.sniffT = 30;
      bubble(d, 'question', 2); sound('snort');
      if (!wrongKnown(s, d.sp, tr.food)) { (s.dietWrong[d.sp] ||= []).push(tr.food); emit('diet', { sp: d.sp, food: tr.food, ok: false }); }
    }
  }

  // ---------- gästerna ----------
  const gate = () => s.objs.find((o) => o.k === 'gate');
  function spawnGuest() {
    const g0 = gate(); if (!g0) return;
    const g = {
      id: gid++, seed: (rnd() * 1e9) | 0, x: (g0.x + 1.5) * TS, y: (g0.y + 2) * TS + 4, tx: g0.x + 1, ty: g0.y + 1,
      path: [[g0.x + 1, g0.y + 1], [g0.x + 1, g0.y]], st: 'walk', goal: null, t: 0, dir: 1,
      hunger: rnd() * 0.4, thirst: rnd() * 0.4, bladder: rnd() * 0.3, energy: 0.8 + rnd() * 0.2, happy: 0.7, money: (40 + rnd() * 60) * planbok(),
      trash: 0, trashT: 0, seen: new Set(), visits: 0, maxVisits: 4 + Math.floor(rnd() * 5),
      lane: (rnd() < 0.5 ? -1 : 1) * (2 + rnd() * 5),   // led på vägen (rapportens del 17), bredare i rapport 2 (r2a3)
    };
    guests.push(g);
    s.stats.guestsTotal++;
    earn(intakt(s.entry));
  }
  function chooseGoal(g) {
    const here = [Math.floor(g.x / TS), Math.floor(g.y / TS)];
    const tryGo = (goal, targets) => {
      if (!targets.length) return false;
      const set = new Set(targets.map(([x, y]) => x + ',' + y));
      const p = findPath(s, here[0], here[1], (x, y) => set.has(x + ',' + y));
      if (!p) return false;
      g.path = p; g.goal = goal; g.st = 'walk'; return true;
    };
    const objsOf = (k) => s.objs.filter((o) => o.k === k);
    const spotsOf = (k, f = () => true) => objsOf(k).filter(f).flatMap((o) => objSpots(s, o).map((p) => [...p, o]));
    // högst 4 gäster vid samma kiosk (på väg dit eller i kön), de andra går vidare
    const kon = (o) => guests.filter((x) => x !== g && !x.gone && x.goal?.ref === o && x.goal.kind === 'shop').length;
    const plats = (o) => kioskKo(o.lvl || 1);   // högre nivå: plats för fler i kön (rapportens del 27)
    const go = (kind, k, f0) => { const f = kind === 'shop' ? (o) => kon(o) < plats(o) && (!f0 || f0(o)) : f0; const sp = spotsOf(k, f); if (!sp.length) return false; const near = sp.sort((a, b) => Math.hypot(a[0] - here[0], a[1] - here[1]) - Math.hypot(b[0] - here[0], b[1] - here[1])).slice(0, 6); return tryGo({ kind, ref: near[0][2] }, near.map((a) => [a[0], a[1]])); };
    // närmaste kiosk som säljer det gästen vill ha; billigare kiosker lockar mer (pris −), dyrare mindre (pris +)
    const goSell = (sell) => {
      const ks = Object.keys(BUILD).filter((k) => BUILD[k].sell === sell);
      const sp = ks.flatMap((k) => spotsOf(k, (o) => kon(o) < plats(o))).map((q) => ({ q, d: Math.hypot(q[0] - here[0], q[1] - here[1]) * (1 + 0.25 * (q[2].step || 0)) }));
      if (!sp.length) return false;
      sp.sort((a, b) => a.d - b.d);
      for (const { q } of sp.slice(0, 3)) if (tryGo({ kind: 'shop', ref: q[2] }, [[q[0], q[1]]])) return true;
      return false;
    };
    if (g.leaving || g.visits >= g.maxVisits || g.happy < 0.18 || g.energy < 0.06) { g.leaving = true; const g0 = gate(); if (g0 && tryGo({ kind: 'exit' }, [[g0.x + 1, g0.y + 1]])) return; }
    // regn: springa under tak. Lavaläsken först (en per skur), sedan bänkar med tak, sist under de andra kioskernas tak
    if (regn.pa && !g.skydd) {
      const ledig = (o) => skyddLedigt(o, g);
      if (g.money > 6 && !g.regnLask && go('skydd', 'kiosk_drink', ledig)) return;
      for (const k of ['bench_roof', 'kiosk_snack', 'kiosk_xmas', 'kiosk_ice', 'kiosk_gift', 'toilet']) if (go('skydd', k, ledig)) return;
    }
    if (g.showWant) { const sh = shows.find((x) => x.id === g.showWant && x.t > 2); g.showWant = null; if (sh && tryGo({ kind: 'watch', ref: sh.e, show: sh }, encSpots(s, sh.e))) return; }
    if (g.trash && go('bin', 'bin', (o) => (o.fill || 0) < 12)) return;
    if (g.bladder > 0.75 && go('toilet', 'toilet')) return;
    if (g.hunger > 0.6 && g.money > 8 && goSell('food')) return;
    if (g.thirst > 0.6 && g.money > 6 && goSell('drink')) return;
    if (g.energy < 0.35 && (go('bench', 'bench', (o) => !o.busy) || go('bench', 'bench_roof', (o) => !o.busy && skyddLedigt(o, g)))) return;
    if (rnd() < 0.18 && g.money > 10 && goSell('fun')) return;
    if (rnd() < 0.12 && g.money > 25 && g.visits >= 2 && goSell('gift')) return;
    if (rnd() < 0.12 && g.money > 30 && !g.safari && goSell('ride')) return;   // safarijeepen, en tur per besök
    if (rnd() < 0.08 && go('fun', 'fountain')) return;
    if (rnd() < 0.06 && go('fun', 'statue_gold')) return;
    // en inhägnad han inte sett, helst med dragningskraft
    const encs = s.encs.filter((e) => !g.seen.has(e.id)).map((e) => ({ e, w: 0.3 + (env.get(e.id)?.app || 0) })).sort((a, b) => b.w * (0.5 + rnd()) - a.w * (0.5 + rnd()));
    for (const { e } of encs.slice(0, 3)) if (tryGo({ kind: 'watch', ref: e }, encSpots(s, e))) return;
    // annars strosa
    g.visits += 0.5;
    const W = Wof(s), cand = [];
    for (let k = 0; k < 40; k++) { const x = (rnd() * 48) | 0, y = (rnd() * 36) | 0; if (isWalk(s, W, x, y)) cand.push([x, y]); }
    if (!tryGo({ kind: 'stroll' }, cand.slice(0, 8))) { g.st = 'idle'; g.t = 2; }
  }
  function arrive(g) {
    const k = g.goal?.kind, o = g.goal?.ref;
    if (k === 'exit') { g.gone = true; if (g.happy > 0.6) addXp(1); return; }
    if (k === 'watch') {
      const E = env.get(o.id);
      g.st = 'watch'; g.t = 3 + rnd() * 3; g.seen.add(o.id); g.visits++;
      g.face = [(o.x + o.w / 2) * TS, (o.y + o.h / 2) * TS];
      const sh = g.goal.show;
      if (sh && sh.t > 0 && E && E.n) {   // på matningsshowen: jubel och dricks
        g.t = 5 + rnd() * 2; g.happy = clamp(g.happy + 0.12); bubble(g, rnd() < 0.5 ? 'exclaim' : 'heart', 3);
        const tip = Math.min(Math.floor(g.money), (1 + Math.floor(rnd() * 3)) * (sh.lakt ? 2 : 1));
        if (tip > 0) { g.money -= tip; earn(tip, g.x, g.y - 20); sh.dricks += tip; s.stats.dricks = (s.stats.dricks || 0) + tip; }
        sh.publik++; emit('cheer', g); addXp(0.5);
        return;
      }
      if (!E || !E.n) { bubble(g, 'sad'); g.happy -= 0.05; if (rnd() < 0.3) sound('sigh'); }
      else {
        const wow = E.app;
        g.happy = clamp(g.happy + 0.04 + wow * 0.015);
        if (wow > 3 || rnd() < 0.3) bubble(g, wow > 5 ? 'exclaim' : 'heart');
        if (wow > 3 && rnd() < 0.3) sound(wow > 5 ? 'ooh' : 'laugh');
        if (wow > 2 && rnd() < 0.25) emit('cheer', g);
        addXp(0.2 + wow * 0.05);
      }
      return;
    }
    if (k === 'shop' && o) {
      const b = BUILD[o.k];
      // ställ dig i kön bredvid de andra i stället för på samma punkt
      const n = guests.filter((x) => x !== g && x.goal?.ref === o && x.st === 'eat').length;
      if (!g.vantaN) { g.x += ((n % 3) - 1) * 6 + (rnd() - 0.5) * 2; g.y += Math.floor(n / 3) * 5; }
      // safarijeepen: vänta i kön tills jeepen står inne och har plats
      if (b.sell === 'ride') { const j = jeepOf(o); if (!j || j.st !== 'vanta' || j.ombord.length >= JEEP_PLATS) { g.st = 'eat'; g.t = 2; g.vantaJeep = o; return; } }
      const pris = betalar(o, g), step = o.step || 0;
      if (step > 0 && rnd() < 0.15 * step) { bubble(g, 'money'); g.happy -= 0.03; g.st = 'idle'; g.t = 1; if (rnd() < 0.3) sound('sigh'); return; }   // för dyrt
      if (g.money >= pris) {
        g.money -= pris; earn(intakt(pris), g.x, g.y - 20); shopInk(o, intakt(pris));
        if (step < 0) g.happy = clamp(g.happy - 0.03 * step);   // billigt gör gästerna gladare
        if (b.sell === 'food') { g.hunger = 0; g.trash = 1 + ((rnd() * 2) | 0); }
        if (b.sell === 'drink') { g.thirst = 0; g.bladder += 0.25; g.trash = 2; }
        if (b.sell === 'fun') { g.happy = clamp(g.happy + 0.12); g.hunger *= 0.6; g.trash = 3; }
        if (b.sell === 'gift') { g.happy = clamp(g.happy + 0.2); bubble(g, 'heart'); if (rnd() < 0.3) sound('laugh'); }
        if (b.sell === 'ride') { const j = jeepOf(o); j.ombord.push(g); g.rider = j; g.safari = true; g.st = 'hide'; g.t = 9999; g.goal = null; g.vantaN = 0; if (rnd() < 0.3) sound('coin'); return; }
        g.trashT = 8 + rnd() * 10;
        g.st = 'eat'; g.t = 2.5 / (1 + 0.35 * ((o.lvl || 1) - 1));
        if (rnd() < 0.3) sound('coin');
      } else { bubble(g, 'money'); g.st = 'idle'; g.t = 1; if (rnd() < 0.3) sound('sigh'); }
      return;
    }
    if (k === 'skydd' && o) {
      if (!regn.pa) { g.st = 'idle'; g.t = 0.3; return; }
      const b = BUILD[o.k];
      if (o.k === 'kiosk_drink' && !g.regnLask && g.money >= betalar(o, g)) {   // en varm Lavaläsk medan det regnar
        const pris = betalar(o, g); g.money -= pris; earn(intakt(pris), g.x, g.y - 20); shopInk(o, intakt(pris)); g.thirst = 0; g.bladder += 0.15; g.regnLask = true;
        g.trash = 2; g.trashT = 20 + rnd() * 20; regn.lask++; if (rnd() < 0.3) sound('coin');
      }
      g.skydd = o; g.t = 999;   // står kvar tills skuren är över (slutRegn)
      if (o.k === 'bench_roof') {
        const n = guests.filter((x) => x !== g && x.skydd === o).length;
        g.st = 'sit'; g.energy = 1; g.x = (o.x + 0.5) * TS + (n ? 4 : -4); g.y = (o.y + 1) * TS - 2; g.skyddSitt = true;
        if (rnd() < 0.5) bubble(g, 'heart');
      } else { g.st = 'shelter'; g.x += Math.round((rnd() - 0.5) * 10); g.dir = 0; }
      return;
    }
    if (k === 'bin' && o) { if ((o.fill || 0) < 12) { o.fill = (o.fill || 0) + 1; g.trash = 0; } g.st = 'idle'; g.t = 0.6; return; }
    if (k === 'toilet') { g.bladder = 0; g.st = 'hide'; g.t = 3; return; }
    if (k === 'bench' && o) { g.energy = 1; g.st = 'sit'; g.t = 5; o.busy = g.id; g.bench = o; g.x = (o.x + 0.5) * TS; g.y = (o.y + 1) * TS - 2; return; }
    if (k === 'fun') { g.happy = clamp(g.happy + 0.08); bubble(g, 'heart'); g.st = 'watch'; g.t = 3; if (rnd() < 0.25) sound('laugh'); return; }
    g.st = 'idle'; g.t = 0.5 + rnd();
  }
  function updateGuest(g, dt) {
    if (g.panik > 0) g.panik -= dt;
    g.hunger += dt / 140; g.thirst += dt / 120; g.bladder += dt / 170; g.energy -= dt / 260;
    if (g.bub) { g.bub.t -= dt; if (g.bub.t <= 0) g.bub = null; }
    if (g.hopp > 0) g.hopp = Math.max(0, g.hopp - dt);
    // regnet: utan tak blir gästen blöt och sur (och suckar oftare); under tak är hon nöjd. Efteråt torkar kläderna.
    if (regn.pa && !g.skydd && g.st !== 'hide') {
      g.wet = Math.min(1, (g.wet || 0) + dt / 10);
      g.happy -= dt * 0.004 * g.wet;   // högst -0,18 på en hel skur: ett avbrott, ingen katastrof
      if (rnd() < dt * 0.08) { bubble(g, 'rain'); if (rnd() < 0.6) sound('sigh'); }
    } else if (g.wet) g.wet = Math.max(0, g.wet - dt / 25);
    if (g.skydd && rnd() < dt * 0.03) bubble(g, rnd() < 0.5 ? 'happy' : 'heart');
    if (g.hunger > 0.95 || g.thirst > 0.95 || g.bladder > 0.97) g.happy -= dt * 0.01;
    // skräp
    if (g.trash) {
      g.trashT -= dt;
      if (g.trashT <= 0 && g.goal?.kind !== 'bin') {
        s.litter.push({ x: Math.round(g.x + (rnd() - 0.5) * 6), y: Math.round(g.y + (rnd() - 0.5) * 4), k: g.trash - 1 });
        g.trash = 0;
        if (s.litter.length > 400) s.litter.shift();
      }
    }
    g.t -= dt;
    if (g.st === 'walk') {
      const nxt = g.path[0];
      if (!nxt) { arrive(g); return; }
      // gå i sitt led: lodrätt på vägen förskjuts x, vågrätt förskjuts y (lite mindre)
      const horis = nxt[1] === Math.floor(g.y / TS) && nxt[0] !== Math.floor(g.x / TS);
      // safarijeepen: gästen kliver åt sidan när en jeep kör förbi (rapport 2, r2a3)
      let dodge = 0;
      for (const j of jeeps.values()) { if (j.st !== 'kor') continue; const ox = g.x - j.x, oy = g.y - j.y; if (Math.abs(ox) < 20 && Math.abs(oy) < 14) { dodge = (horis ? (oy >= 0 ? 1 : -1) : (ox >= 0 ? 1 : -1)) * 9; break; } }
      g.dg = (g.dg || 0) + (dodge - (g.dg || 0)) * Math.min(1, dt * 6);
      if (g.byt > 0) g.byt -= dt;
      const ln = Math.max(-9, Math.min(9, (g.lane || 0) + g.dg));
      const tx = (nxt[0] + 0.5) * TS + (horis ? 0 : ln), ty = (nxt[1] + 0.5) * TS + 4 + (horis ? ln * 0.6 : 0), dx = tx - g.x, dy = ty - g.y, dist = Math.hypot(dx, dy);
      let v = 17 * (g.leaving ? 1.2 : 1) * (regn.pa && g.goal?.kind === 'skydd' ? 1.7 : 1) * (g.panik > 0 ? 1.7 : 1);   // springer under tak, eller undan en rymd dinosaurie
      // avstånd: går någon tätt framför i samma led saktar gästen in, så att de inte går i en klump
      // och byter led för att gå om, i stället för att alla blir stående i en kolumn (rapport 2, r2a3)
      if (dist > 0) for (const o of guests) { if (o === g || o.st !== 'walk') continue; const ox = o.x - g.x, oy = o.y - g.y; if (Math.abs(ox) < 5 && Math.abs(oy) < 7 && ox * dx + oy * dy > 0) { v *= 0.35; if (!(g.byt > 0)) { g.lane = (Math.abs(o.lane || 0) < 4.5 ? (rnd() < 0.5 ? -1 : 1) * (5 + rnd() * 2) : (rnd() < 0.5 ? -1 : 1) * (1 + rnd() * 3)); g.byt = 2; } break; } }
      if (dist < 1) { g.path.shift(); if (!g.path.length) arrive(g); }
      else { g.x += dx / dist * Math.min(dist, v * dt); g.y += dy / dist * Math.min(dist, v * dt); g.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : (dy > 0 ? 0 : 1); }
      // smutsigt omkring sig
      if (rnd() < dt * 0.3) { const near = s.litter.filter((l) => Math.abs(l.x - g.x) < 40 && Math.abs(l.y - g.y) < 40).length; if (near >= 3) { g.happy -= 0.02; if (rnd() < 0.3) { bubble(g, 'trash'); if (rnd() < 0.4) sound('sigh'); } } }
      return;
    }
    if (g.rider) return;   // åker safari: jeepen sköter gästen
    if (g.t <= 0 && g.vantaJeep) {   // står i kön till safarijeepen: försök igen, ge upp efter ~30 s
      const o = g.vantaJeep; g.vantaJeep = null;
      if (s.objs.includes(o) && (g.vantaN = (g.vantaN || 0) + 1) < 15) { arrive(g); return; }
      g.vantaN = 0;
    }
    if (g.t <= 0) {
      if (g.bench) { g.bench.busy = 0; g.bench = null; g.y += 6; }
      chooseGoal(g);
    }
  }

  // ---------- personalen ----------
  function syncWalkers() {
    for (const p of s.staff) if (!walkers.find((w) => w.id === p.id)) {
      const g0 = gate(); if (!g0) return;
      walkers.push({ id: p.id, role: p.role, x: (g0.x + 1.5) * TS, y: g0.y * TS, path: [], st: 'idle', t: 1, dir: 0 });
    }
    for (let i = walkers.length - 1; i >= 0; i--) if (!s.staff.find((p) => p.id === walkers[i].id)) walkers.splice(i, 1);
  }
  function updateWalker(w, dt) {
    if (w.bub) { w.bub.t -= dt; if (w.bub.t <= 0) w.bub = null; }
    w.t -= dt;
    const here = [Math.floor(w.x / TS), Math.floor(w.y / TS)];
    if (w.role === 'scientist') {
      const lab = s.objs.find((o) => o.k === 'lab');
      if (lab) { w.x = (lab.x + 0.5 + (w.id % 3)) * TS; w.y = (lab.y + 2) * TS + 2; w.st = 'idle'; w.dir = 0; }
      return;
    }
    if (w.st === 'walk') {
      const nxt = w.path[0];
      if (!nxt) { w.st = 'work'; w.t = 1.2; return; }
      const tx = (nxt[0] + 0.5) * TS, ty = (nxt[1] + 0.5) * TS + 4, dx = tx - w.x, dy = ty - w.y, dist = Math.hypot(dx, dy);
      if (dist < 1) w.path.shift();
      else { w.x += dx / dist * Math.min(dist, 22 * dt); w.y += dy / dist * Math.min(dist, 22 * dt); w.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 2) : (dy > 0 ? 0 : 1); }
      return;
    }
    if (w.st === 'work' && w.t <= 0) {
      // jobbet utförs vid målet
      if (w.job?.kind === 'litter') {
        const L0 = s.litter.indexOf(w.job.ref); if (L0 >= 0) s.litter.splice(L0, 1);
        for (let i = s.litter.length - 1; i >= 0; i--) if (Math.abs(s.litter[i].x - w.x) < 18 && Math.abs(s.litter[i].y - w.y) < 18) s.litter.splice(i, 1);
      }
      if (w.job?.kind === 'bin') { if (w.job.ref.fill) s.stats.emptied = (s.stats.emptied || 0) + 1; w.job.ref.fill = 0; }
      if (w.job?.kind === 'trough' && refill(w.job.ref, w.job.food, true)) startShow(w.job.ref, w);
      w.job = null; w.st = 'idle'; w.t = 0.5;
      return;
    }
    if (w.st !== 'idle' || w.t > 0) return;
    let targets = [], job = null;
    if (w.role === 'janitor') {
      const full = s.objs.find((o) => o.k === 'bin' && (o.fill || 0) >= 8 && !walkers.some((x) => x !== w && x.job?.ref === o));
      if (full) { targets = objSpots(s, full); job = { kind: 'bin', ref: full }; }
      else if (s.litter.length) {
        const l = s.litter.filter((l) => !walkers.some((x) => x !== w && x.job?.ref === l)).sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))[0];
        if (l) { const tx = Math.floor(l.x / TS), ty = Math.floor(l.y / TS); targets = [[tx, ty], [tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]]; job = { kind: 'litter', ref: l }; }
      }
    }
    if (w.role === 'keeper') {
      for (const e of s.encs) {
        const tr = s.objs.find((o) => o.k === 'trough' && o.enc === e.id);
        if (!tr || tr.amt > 4 || !e.gate || walkers.some((x) => x !== w && x.job?.ref === tr)) continue;
        const food = bestFood(e);
        if (!food) continue;
        targets = [[e.gate.ox, e.gate.oy]]; job = { kind: 'trough', ref: tr, food }; break;
      }
    }
    if (job) {
      const set = new Set(targets.map((p) => p.join(',')));
      const p = findPath(s, here[0], here[1], (x, y) => set.has(x + ',' + y));
      if (p) { w.path = p; w.st = 'walk'; w.job = job; return; }
    }
    // strosa en bit
    w.t = 2 + rnd() * 2;
    const W = Wof(s), c = [];
    for (let k = 0; k < 20; k++) { const x = here[0] + ((rnd() * 9) | 0) - 4, y = here[1] + ((rnd() * 9) | 0) - 4; if (isWalk(s, W, x, y)) c.push([x, y]); }
    if (c.length) { const set = new Set(c.map((p) => p.join(','))); const p = findPath(s, here[0], here[1], (x, y) => set.has(x + ',' + y), 300); if (p && p.length) { w.path = p; w.st = 'walk'; w.job = null; } }
  }
  // maten som passar flest i inhägnaden (bara känd mat)
  function bestFood(e) {
    const ds = encDinos(s, e); if (!ds.length) return null;
    const score = {};
    for (const d of ds) for (const f of (s.dietKnown[d.sp] || [])) score[f] = (score[f] || 0) + 1;
    const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
    return best ? best[0] : null;
  }
  sim.bestFood = bestFood;
  const TROUGH_MAX = 12;
  // matningsshowen (rapportens del 28): när djurskötaren fyllt foderbordet samlas gästerna i närheten vid inhägnaden,
  // jublar och ger dricks. En show i taget per inhägnad, i 14 s.
  // Vattenshowen (rapport 2, r2s5): i en lagun med havsödlor hoppar de ur vattnet under showen. Står en läktare högst
  // tre rutor från lagunens staket blir det show av sig själv var fjärde minut, publiken får vara 30 och dricksen dubblas.
  const harHav = (e) => s.dinos.some((d) => d.enc === e.id && SPECIES[d.sp].sea);
  const laktareVid = (e) => s.objs.find((o) => o.k === 'stand' && o.x + 3 > e.x - 3 && o.x < e.x + e.w + 3 && o.y + 2 > e.y - 3 && o.y < e.y + e.h + 3);
  sim.laktareVid = laktareVid; sim.harHav = harHav;
  function startShow(tr, w) {
    const e = s.encs.find((q) => q.id === tr.enc);
    if (!e || !s.dinos.some((d) => d.enc === e.id) || shows.some((x) => x.e === e)) return;
    const vatten = harHav(e), lakt = vatten && !!laktareVid(e);
    const sh = { id: showId++, e, t: vatten ? 18 : 14, x: (e.x + e.w / 2) * TS, y: (e.y + e.h) * TS - 10, dricks: 0, publik: 0, vatten, lakt };   // rubriken vid främre staketet
    shows.push(sh); if (w) bubble(w, 'heart', 3);
    const cy = (e.y + e.h / 2) * TS, dist = (g) => Math.hypot(g.x - sh.x, g.y - cy);
    const fria = guests.filter((g) => !(g.gone || g.leaving || g.skydd || g.bench || g.st === 'eat' || g.st === 'sit' || g.panik > 0)
      && !(g.st === 'walk' && g.goal?.kind !== 'stroll' && g.goal?.kind !== 'watch') && dist(g) <= (lakt ? 16 : 12) * TS);
    for (const g of fria.sort((a, b) => dist(a) - dist(b)).slice(0, lakt ? 30 : 20)) { g.showWant = sh.id; g.st = 'idle'; g.t = 0; g.path = []; g.goal = null; }   // högst 20 i publiken (30 med läktare)
    emit('show', sh);
  }
  // havsödlorna hoppar under vattenshowen, och läktaren startar en show av sig själv
  let lagunT = 20;
  function stepLagun(dt) {
    for (const sh of shows) if (sh.vatten) for (const d of s.dinos) {
      if (d.enc !== sh.e.id || !SPECIES[d.sp].sea || d.loose || d.st === 'happy') continue;
      if (rnd() < dt * 0.9) { d.st = 'happy'; d.stT = 1.6; d.goal = null; if (rnd() < 0.5) bubble(d, 'heart', 1.4); if (rnd() < 0.3) dinoLjud(SPECIES[d.sp], d); }
    }
    if ((lagunT -= dt) > 0) return;
    lagunT = 240;
    for (const e of s.encs) if (harHav(e) && laktareVid(e) && !shows.some((x) => x.e === e)) { const tr = s.objs.find((o) => o.k === 'trough' && o.enc === e.id); startShow(tr || { enc: e.id }, null); }
  }
  sim.shows = shows; sim.startShow = startShow;   // för proven
  // safarijeepen (rapportens del 31): en jeep per station. Gästerna köper biljett i stationen och kliver på; jeepen åker när
  // fyra sitter i eller efter 8 s, kör längs vägarna förbi upp till fem inhägnader med djur och tillbaka. Passagerarna blir
  // gladare för varje inhägnad, och stationen tjänar biljetten (prisknapparna och nivåerna som kioskerna).
  const jeeps = new Map(), JEEP_V = 30, JEEP_PLATS = 4;
  function jeepOf(o) {
    let j = jeeps.get(o.id);
    if (!j) {
      const sp = objSpots(s, o)[0]; if (!sp) return null;
      j = { o, hem: sp, x: (sp[0] + 0.5) * TS, y: (sp[1] + 0.5) * TS + 4, st: 'vanta', t: 0, path: [], ombord: [], sett: new Set(), face: 'r', wow: 0, turer: 0 };
      jeeps.set(o.id, j);
    }
    return j;
  }
  function jeepRutt(j) {
    let [cx, cy] = j.hem; const rutt = [], kvar = s.encs.filter((e) => encDinos(s, e).length);
    for (let n = 0; n < 5 && kvar.length && rutt.length < 140; n++) {
      const m = new Map(); for (const e of kvar) for (const [x, y] of encSpots(s, e)) if (!m.has(x + ',' + y)) m.set(x + ',' + y, e);
      const p = findPath(s, cx, cy, (x, y) => m.has(x + ',' + y), 6000); if (!p || !p.length) break;
      const [ex, ey] = p[p.length - 1], e = m.get(ex + ',' + ey);
      rutt.push(...p); kvar.splice(kvar.indexOf(e), 1); cx = ex; cy = ey;
    }
    const hem = findPath(s, cx, cy, (x, y) => x === j.hem[0] && y === j.hem[1], 6000); if (hem) rutt.push(...hem);
    return rutt;
  }
  function avstig(g, j, nojd) {
    g.st = 'idle'; g.t = 0.5 + rnd(); g.rider = null; g.goal = null; g.path = []; g.visits += 1;
    g.x = j.x + (rnd() - 0.5) * 10; g.y = j.y + (rnd() - 0.5) * 4;
    if (nojd) { g.happy = clamp(g.happy + 0.1); bubble(g, 'heart', 2); s.stats.safari = (s.stats.safari || 0) + 1; }
  }
  function stepJeeps(dt) {
    for (const o of s.objs) if (o.k === 'safari') jeepOf(o);
    for (const [id, j] of jeeps) {
      if (!s.objs.includes(j.o)) { for (const g of j.ombord.splice(0)) avstig(g, j, false); jeeps.delete(id); continue; }
      if (j.wow > 0) j.wow -= dt;
      if (j.st === 'vanta') {
        if (j.ombord.length) j.t += dt;
        if (j.ombord.length >= JEEP_PLATS || (j.ombord.length && j.t > 8)) { j.path = jeepRutt(j); j.st = 'kor'; j.t = 0; j.sett.clear(); j.turer++; if (j.turer === 1 || rnd() < 0.3) sound('cheer'); emit('safari', j); }
        continue;
      }
      const nxt = j.path[0];
      if (!nxt) { for (const g of j.ombord.splice(0)) avstig(g, j, true); j.st = 'vanta'; j.t = 0; j.x = (j.hem[0] + 0.5) * TS; j.y = (j.hem[1] + 0.5) * TS + 4; continue; }
      const tx = (nxt[0] + 0.5) * TS, ty = (nxt[1] + 0.5) * TS + 4, dx = tx - j.x, dy = ty - j.y, d = Math.hypot(dx, dy);
      if (d < 1) {
        j.path.shift();
        for (const e of s.encs) if (!j.sett.has(e.id) && nxt[0] >= e.x - 1 && nxt[0] <= e.x + e.w && nxt[1] >= e.y - 1 && nxt[1] <= e.y + e.h) {
          j.sett.add(e.id); const E = env.get(e.id);
          if (E && E.n) { for (const g of j.ombord) { g.happy = clamp(g.happy + 0.05 + E.app * 0.01); g.seen.add(e.id); } j.wow = 2; addXp(0.3 * j.ombord.length); if (rnd() < 0.5) sound(E.app > 5 ? 'ooh' : 'laugh'); }
        }
      } else { const v = Math.min(d, JEEP_V * dt); j.x += dx / d * v; j.y += dy / d * v; j.face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'); }
    }
  }
  sim.jeeps = jeeps; sim.jeepOf = jeepOf;
  function refill(tr, food, byKeeper = false) {
    const need = tr.food === food ? TROUGH_MAX - tr.amt : TROUGH_MAX;
    const cost = need * FOODS[food].cost;
    if (!spend(cost)) { if (!byKeeper) emit('toast', ['Not enough coins', 'För lite mynt']); return false; }
    tr.food = food; tr.amt = TROUGH_MAX;
    return true;
  }

  // ---------- dagen ----------
  function newDay() {
    s.day++;
    const wages = s.staff.reduce((a, p) => a + STAFF[p.role].wage, 0);
    s.cash -= wages; s.stats.costDay += wages;
    s.stats.lastIncome = s.stats.incomeDay; s.stats.lastCost = s.stats.costDay;
    s.stats.incomeDay = 0; s.stats.costDay = 0;
    s.stats.lastDrift = (s.stats.driftDay || 0) - wages; s.stats.driftDay = 0;   // gästernas pengar minus lönerna
    for (const o of s.objs) if (o.ink) o.ink = { idag: 0, kidag: 0, igar: o.ink.idag, kigar: o.ink.kidag };
    addXp(Math.round(s.stats.rating * 4));
    // avel: hane + hona av samma art, vuxna, trivs, och ett tomt bo
    for (const e of s.encs) {
      const nest = s.objs.find((o) => o.k === 'nest' && o.enc === e.id && !o.egg);
      if (!nest) continue;
      const ds = encDinos(s, e).filter((d) => isAdult(d) && d.happy >= 0.62);
      const bySp = {};
      for (const d of ds) (bySp[d.sp] ||= []).push(d);
      for (const [sp, list] of Object.entries(bySp)) {
        if (!list.some((d) => d.sex === 'm') || !list.some((d) => d.sex === 'f')) continue;
        e.breed ||= {};
        e.breed[sp] = (e.breed[sp] || 0) + 1;
        if (e.breed[sp] >= SPECIES[sp].eggDays && rnd() < 0.8) {
          e.breed[sp] = 0;
          const pair = breedPair(list), mut = rnd() < nestMut(s, pair);
          const arv = mut && s.research.done.includes('r_mutavel') ? pair.map((d) => d.mut).filter((m) => MUT_IDS.includes(m)) : [];
          nest.egg = { kind: sp, mut, ...(arv.length ? { arv } : {}) };
          emit('nestEgg', { e, nest, sp, mut });
          break;
        }
      }
    }
    emit('day', s.day);
  }

  // ---------- betyget ----------
  function computeRating() {
    const ds = s.dinos.filter((d) => d.enc);
    const app = [...env.values()].reduce((a, E) => a + E.app, 0);
    const dinoScore = clamp(app / (6 + s.lvl * 2.5));
    const dinoHappy = ds.length ? ds.reduce((a, d) => a + d.happy, 0) / ds.length : 0;
    const gH = guests.length ? guests.reduce((a, g) => a + g.happy, 0) / guests.length : 0.6;
    const clean = 1 - clamp(s.litter.length / (6 + guests.length * 0.25));
    const cnt = (k) => s.objs.filter((o) => o.k === k).length;
    const amen = clamp((cnt('kiosk_snack') * 14 + cnt('kiosk_drink') * 12 + cnt('kiosk_ice') * 10 + cnt('kiosk_gift') * 8 + cnt('bin') * 5 + cnt('bench') * 3 + cnt('bench_roof') * 4 + cnt('toilet') * 18 + cnt('fountain') * 6 + cnt('statue') * 6 + cnt('statue_gold') * 10) / Math.max(25, guests.length * 2.2));
    const r = 1 + 4 * (0.32 * dinoScore + 0.18 * dinoHappy + 0.2 * gH + 0.15 * clean + 0.15 * amen) + vipBonus(s);   // VIP-önskemålet uppfyllt: en halv stjärna till i dag (r2s4)
    s.stats.rating = Math.round(clamp(r, 1, 5) * 2) / 2;
    s.stats.parts = { dinoScore, dinoHappy, gH, clean, amen };
    s.stats.guestsNow = guests.length;
    s.stats.appeal = app;
  }
  sim.computeRating = computeRating;
  // hur många gäster parken drar
  function targetGuests() {
    const app = s.stats.appeal || 0;
    const cap = 12 + s.lvl * 8;
    const fair = 10 + app * 3;
    const priceF = clamp(1.4 - 0.6 * s.entry / fair, 0.15, 1.2);
    const n = (4 + app * 4) * (0.5 + s.stats.rating / 5) * priceF;
    return Math.min(cap, Math.round(n));
  }
  sim.targetGuests = targetGuests;

  // ---------- regnskuren ----------
  // Platser under tak: kiosker 3–4 gäster, toaletterna 2, en bänk med tak 2 (den som redan sitter där räknas).
  const SKYDD = { kiosk_drink: 4, kiosk_snack: 3, kiosk_ice: 3, kiosk_gift: 3, toilet: 2, bench_roof: 2 };
  function skyddLedigt(o, g) {
    const n = guests.filter((x) => x !== g && (x.skydd === o || (x.goal?.ref === o && (x.goal.kind === 'skydd' || x.goal.kind === 'bench')) || x.bench === o)).length;
    return n < (SKYDD[o.k] || 0);
  }
  function startRegn(sek = REGN_SEK) {
    if (regn.pa) return;
    regn.pa = true; regn.kvar = sek; regn.lask = 0; regn.antal++;
    // alla som är ute letar tak direkt (de som är på toa eller på väg ut låter vi vara)
    for (const g of guests) {
      if (g.st === 'hide' || g.leaving) continue;
      if (g.bench) { if (g.bench.k === 'bench_roof') { g.skydd = g.bench; g.bench = null; g.skyddSitt = true; g.t = 999; continue; } g.bench.busy = 0; g.bench = null; g.y += 6; }
      g.st = 'idle'; g.t = rnd() * 0.6; g.path = []; g.goal = null;
    }
    emit('regn', { pa: true });
  }
  function slutRegn() {
    regn.pa = false; regn.nasta = REGN_MELLAN[0] + rnd() * (REGN_MELLAN[1] - REGN_MELLAN[0]);
    let dricks = 0, torra = 0;
    for (const g of guests) {
      g.regnLask = false;
      if (!g.skydd) continue;
      torra++;
      if (g.skydd.k === 'bench_roof') { earn(4, g.x, g.y - 22); dricks += 4; addXp(0.5); }   // bonus för bänkarna med tak
      g.happy = clamp(g.happy + 0.05);
      if (g.skyddSitt) { g.y += 6; g.skyddSitt = false; if (g.skydd.busy === g.id) g.skydd.busy = 0; }
      g.skydd = null; g.st = 'idle'; g.t = rnd() * 1.5; bubble(g, 'happy');
    }
    emit('regn', { pa: false, dricks, torra, lask: regn.lask });
  }
  sim.startRegn = startRegn;
  sim.slutRegn = () => { if (regn.pa) slutRegn(); };
  function stepRegn(dt) {
    regn.styrka = clamp(regn.styrka + (regn.pa ? dt : -dt) / 3);
    if (regn.pa) { regn.kvar -= dt; if (regn.kvar <= 0) slutRegn(); return; }
    if (!hooks.regnOk?.()) return;
    regn.nasta -= dt;
    if (regn.nasta <= 0) { if (guests.length >= 4) startRegn(); else regn.nasta = 30; }
  }

  // ---------- huvudloopen ----------
  // Dinoboken: guldstaty när alla fem mutationer av en art är hittade, bärnsten för var femte art (även i efterhand)
  let bokKoll = true;
  function bokBel() {
    s.guldstaty ||= {}; s.statyer ||= [];
    for (const sp of Object.keys(s.seen)) if (SPECIES[sp] && !s.guldstaty[sp] && MUT_IDS.every((m) => s.seen[sp][m])) { s.guldstaty[sp] = 1; s.statyer.push(sp); emit('guldstaty', sp); }
    const steg = Math.floor(SPECIES_IDS.filter((k) => s.seen[k]).length / 5);
    s.bokBel ??= 0;
    while (s.bokBel < steg) { s.bokBel++; s.amber += BOK_BARNSTEN; emit('bokBarnsten', { n: s.bokBel * 5, amber: BOK_BARNSTEN }); }
  }
  sim.bokBel = bokBel;
  // ---------- vinterlek (rapport 2, r2a8) ----------
  // 1 dec–6 jan: ibland stannar en gäst vid vägen och bygger en snögubbe (står kvar i 2 minuter) eller gör en snöängel.
  // Finns bara i minnet, som gästerna.
  const snolek = []; let snoT = 15;
  sim.snolek = snolek;
  function stepSnolek(dt) {
    for (let i = snolek.length - 1; i >= 0; i--) if ((snolek[i].t += dt) > snolek[i].life) snolek.splice(i, 1);
    if (!vinterNu() || !(hooks.regnOk?.() ?? true)) return;
    if ((snoT -= dt) > 0 || snolek.length >= 4) return;
    snoT = 25 + rnd() * 35;
    const cand = guests.filter((q) => q.st === 'walk' && !q.leaving && !q.rider && !(q.panik > 0));
    const g = cand[Math.floor(rnd() * cand.length)]; if (!g) return;
    const W = Wof(s), tx = Math.floor(g.x / TS), ty = Math.floor(g.y / TS);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => rnd() - 0.5);
    for (const [dx, dy] of dirs) {
      const X = tx + dx, Y = ty + dy; if (!inMap(X, Y)) continue;
      const n = idx(X, Y);
      if (!W.owned[n] || W.occ[n] || W.fence[n] || s.tiles[n] !== T.GRASS || encAt(s, X, Y)) continue;
      if (snolek.some((v) => Math.abs(v.x - (X + 0.5) * TS) < TS && Math.abs(v.y - (Y + 0.5) * TS) < TS)) continue;
      const k = rnd() < 0.6 ? 'gubbe' : 'angel';
      snolek.push({ k, x: (X + 0.5) * TS, y: (Y + 0.5) * TS + 3, t: 0, life: k === 'gubbe' ? 120 : 60, id: g.id });
      g.path = []; g.st = 'watch'; g.face = [(X + 0.5) * TS, (Y + 0.5) * TS]; g.t = k === 'gubbe' ? 3.5 : 2.5;
      if (rnd() < 0.5) bubble(g, 'happy', 2);
      return;
    }
  }
  sim.update = function (dt0) {
    if (sim.paused) return;
    const steps = sim.speed;
    for (let k = 0; k < steps; k++) step(dt0);
  };
  function step(dt) {
    if (bokKoll) { bokKoll = false; bokBel(); }
    envT -= dt; if (envT <= 0) { envT = 1; computeEnv(); }
    rateT -= dt; if (rateT <= 0) { rateT = 2; computeRating(); }
    secT -= dt;
    if (secT <= 0) {
      secT = 1;
      // forskning
      if (s.objs.some((o) => o.k === 'lab')) {
        const sci = s.staff.filter((p) => p.role === 'scientist').length;
        s.research.rp += (1 + sci) / 6 * (hooks.researchBoost?.() || 1);
      }
      syncWalkers();
      // ett ägg i kläckeriet blev klart: påminnelseklockan (pip) och en ruta, en gång per ägg
      for (const x of s.incub) if (x && !x.redo && Date.now() >= x.t0 + x.dur) { x.redo = true; sound('bell'); emit('eggReady', x); }
      // målet
      const G = GOALS[s.goalIdx];
      if (G && !s.goalDone && G.test(s)) { s.goalDone = true; emit('goal', G); }
    }
    stepRegn(dt);
    stepEscape(dt);
    stepJeeps(dt);
    stepSnolek(dt);
    for (let i = shows.length - 1; i >= 0; i--) if ((shows[i].t -= dt) <= 0) { emit('showSlut', shows[i]); shows.splice(i, 1); }
    stepLagun(dt);
    s.dayT += dt;
    if (s.dayT >= DAY_SEC) { s.dayT -= DAY_SEC; newDay(); }
    // gäster
    spawnT -= dt;
    // VIP-gästen (rapport 2, r2s4): kommer en gång om dagen och stannar tills önskemålet är uppfyllt eller dagen är slut
    if ((vipT -= dt) <= 0) {
      vipT = 3;
      const V = vip(s), har = guests.find((g) => g.vip);
      // (kommer också tillbaka efter en omstart, men säger bara till första gången)
      if (V && !V.klar && !har && s.objs.some((o) => o.k === 'gate')) { spawnGuest(); const g = guests[guests.length - 1]; if (g) { g.vip = V.sp; g.maxVisits = 99; g.money += 100; if (!V.kom) { V.kom = true; emit('vipKom', V.sp); } } }
      if (V?.klar && !V.sagt) { V.sagt = true; computeRating(); emit('vipKlar', V.sp); if (har) { har.happy = 1; har.maxVisits = har.visits + 2; bubble(har, 'heart', 4); } }
      if (har && (!V || V.sp !== har.vip)) har.maxVisits = har.visits;   // ny dag: gästen går hem
    }
    if (spawnT <= 0) { spawnT = 1.2 + rnd() * 1.6; if (guests.length < targetGuests() && s.objs.some((o) => o.k === 'gate')) spawnGuest(); }
    for (const g of guests) updateGuest(g, dt);
    for (let i = guests.length - 1; i >= 0; i--) if (guests[i].gone) guests.splice(i, 1);
    for (const d of s.dinos) if (d.enc) updateDino(d, dt);
    for (const w of walkers) updateWalker(w, dt);
  }

  // ---------- äggen och kläckningen ----------
  function rollSpecies(minOrd = 0) {
    let r = rnd(), rar = 'common';
    const pool = RARITIES.filter((x) => RARITY[x].ord >= minOrd);
    const tot = pool.reduce((a, x) => a + RARITY[x].odds, 0);
    r *= tot;
    for (const x of pool) { r -= RARITY[x].odds; if (r <= 0) { rar = x; break; } rar = x; }
    // havsödlorna kommer ur mysterieäggen först när Lagunen är framforskad (r2s5)
    const lagun = s.research.done.includes('r_lagoon');
    return pick(NORMAL_SPECIES.filter((k) => SPECIES[k].rar === rar && (lagun || !SPECIES[k].sea)));
  }
  function rollMut() { let r = rnd(); for (const m of MUT_IDS) { r -= MUTATIONS[m].chance; if (r <= 0) return m; } return MUT_IDS[0]; }
  function eggDur(egg) {
    let min = egg.kind === 'mystery' ? 4 : egg.kind === 'mutant' ? 8 : egg.kind === 'winter' ? 6 : egg.kind === 'fire' ? 8 : SPECIES[egg.kind].hatchMin;
    if (egg.min) min = egg.min;
    if (egg.fast) min = 0.25;
    if (owns('allt')) min /= 2;
    return Math.round(min * 60000);
  }
  sim.eggDur = eggDur;
  function hatchRoll(egg) {
    let sp = egg.kind, mut = null;
    if (egg.kind === 'mystery') sp = rollSpecies();
    if (egg.kind === 'mutant') { sp = rollSpecies(); mut = rollMut(); }
    // vinterägget: snöraptor (bara med stålstängsel, så att den har någonstans att bo), annars en art med frost
    if (egg.kind === 'winter') { if (s.research.done.includes('r_steel') && rnd() < WINTER_RAPTOR) sp = 'frost'; else { sp = rollSpecies(); mut = 'frost'; } }
    // eldägget (Vulkanveckan): Glödkam med stålstängsel, annars en sällsynt eller bättre art
    if (egg.kind === 'fire') sp = s.research.done.includes('r_steel') && rnd() < EMBER_CHANCE ? 'ember' : rollSpecies(2);
    if (egg.mut) mut = egg.arv?.length && rnd() < 0.7 ? egg.arv[Math.floor(rnd() * egg.arv.length)] : rollMut();   // ärver ofta förälderns färg
    const ok = egg.sure || rnd() < RARITY[SPECIES[sp].rar].hatch;
    return { ok, sp, mut, sex: egg.sex || (rnd() < 0.5 ? 'm' : 'f') };
  }
  sim.hatchRoll = hatchRoll;   // för proven
  sim.newDay = () => newDay();

  // ---------- handlingarna ----------
  const A = {
    path(x, y) {
      const c = canPlace(s, 'path', x, y); if (!c.ok) return c;
      spend(BUILD.path.cost); s.tiles[idx(x, y)] = T.PATH; rebuild(s); return { ok: true };
    },
    build(k, x, y) {
      const b = BUILD[k];
      if (b.lvl && s.lvl < b.lvl) return { ok: false, why: ['Unlocks at park level {0}', 'Låses upp på parknivå {0}'], arg: b.lvl };
      if (b.need && !s.research.done.includes(b.need)) return { ok: false, why: ['Research it in the lab first', 'Forska fram den i labbet först'] };
      const fri = (s.gratis?.[k] || 0) > 0;
      if (b.event === 'vinter' && !vinterNu() && !fri) return { ok: false, why: ['Only in winter', 'Bara på vintern'] };
      if ((k === 'lab' || k === 'staff_hut') && s.objs.some((o) => o.k === k)) return { ok: false, why: ['You already have one', 'Du har redan en'] };
      if (b.reward && !(s.statyer || []).length) return { ok: false, why: ['Find all 5 mutations of a species in the Dino Book', 'Hitta alla 5 mutationer av en art i Dinoboken'] };
      const c = canPlace(s, k, x, y, null, fri); if (!c.ok) return c;
      if (fri) s.gratis[k]--; else spend(b.cost);
      const o = addObj(s, k, x, y); if (b.reward) o.sp = s.statyer.shift(); sound('place'); s.stats.built = (s.stats.built || 0) + 1;
      return { ok: true, o, fri };
    },
    enclose(x, y, w, h, level) {
      const F = FENCES[level];
      if (F.need && !s.research.done.includes(F.need)) return { ok: false, why: ['Research it in the lab first', 'Forska fram den i labbet först'] };
      const c = canEnclose(s, x, y, w, h, level); if (!c.ok) return c;
      spend(c.cost); const e = addEnc(s, x, y, w, h, level); sound('fence'); s.stats.built = (s.stats.built || 0) + 1; computeEnv(); return { ok: true, e };
    },
    // byt till starkare staket utan att riva: staketrutorna × prisskillnaden. Dinosaurierna bor kvar.
    upgradeFence(encId, level) {
      const e = s.encs.find((q) => q.id === encId), F = FENCES[level];
      if (!e || !F || level <= e.fence) return { ok: false };
      if (F.need && !s.research.done.includes(F.need)) return { ok: false, why: ['Research it in the lab first', 'Forska fram den i labbet först'] };
      const cost = fenceUpgradeCost(e, level);
      if (!spend(cost)) return { ok: false, why: ['Not enough coins', 'För lite mynt'], money: true };
      e.fence = level; rebuild(s); sound('fence'); computeEnv(); emit('fenceUp', e); return { ok: true, e, cost };
    },
    terrain(encId, x, y, ter) {
      const e = s.encs.find((q) => q.id === encId), i = e && interior(e);
      if (!e || x < i.x || y < i.y || x >= i.x + i.w || y >= i.y + i.h) return { ok: false };
      const code = TER_CODE[ter]; if (s.tiles[idx(x, y)] === code) return { ok: true, same: true };
      if (objAt(s, x, y)) return { ok: false, why: ['Something is in the way', 'Något står i vägen'] };
      const cost = 5 + (ter === 'water' ? 10 : ter === 'rock' ? 5 : 0);
      if (!spend(cost)) return { ok: false, why: ['Not enough coins', 'För lite mynt'], money: true };
      s.tiles[idx(x, y)] = code; rebuild(s); return { ok: true };
    },
    bulldoze(x, y) {
      if (!inMap(x, y)) return { ok: false };
      const o = objAt(s, x, y);
      if (o) {
        if (BUILD[o.k].cat === 'core' && o.k !== 'lab' && o.k !== 'staff_hut') return { ok: false, why: ["That can't be removed", 'Den går inte att riva'] };
        if (o.k === 'statue_gold' && o.sp) (s.statyer ||= []).push(o.sp);   // bysten går tillbaka till lagret
        removeObj(s, o); earn(sim.rivPengar(o), null, null, true); sound('riv'); return { ok: true };
      }
      const W = Wof(s);
      if (W.fence[idx(x, y)]) {
        const e = W.encById.get(W.fence[idx(x, y)]);
        for (const d of encDinos(s, e)) d.enc = 0;
        removeEnc(s, e); sound('riv'); computeEnv(); return { ok: true, enc: true };
      }
      if (s.tiles[idx(x, y)] === T.PATH) { s.tiles[idx(x, y)] = T.GRASS; rebuild(s); sound('riv'); return { ok: true }; }
      return { ok: false };
    },
    land(p) {
      if (!buyablePlots(s).includes(p) || !plotBuyable(p)) return { ok: false };
      const c = nextLandCost(s);
      if (!spend(c)) return { ok: false, why: ['Not enough coins', 'För lite mynt'], money: true };
      s.plots.push(p); rebuild(s); sound('build'); addXp(15); return { ok: true };
    },
    feed(objId, food) {
      const tr = s.objs.find((o) => o.id === objId && o.k === 'trough'); if (!tr) return { ok: false };
      const ok = refill(tr, food); if (ok) { sound('place'); s.stats.feeds = (s.stats.feeds || 0) + 1; } return { ok };
    },
    catchDino(id) { const d = s.dinos.find((q) => q.id === id); if (!d?.loose) return { ok: false }; catchDino(d, 'player'); return { ok: true }; },
    collectNest(objId) {
      const n = s.objs.find((o) => o.id === objId && o.k === 'nest'); if (!n || !n.egg) return { ok: false };
      s.eggs.push({ id: 'e' + (s.nextEgg++), kind: n.egg.kind, mut: n.egg.mut, nest: true, ...(n.egg.arv ? { arv: n.egg.arv } : {}) });
      n.egg = null; s.stats.nestEggs++; sound('crack'); addXp(8); emit('nestPlockat', n); return { ok: true };
    },
    incubate(eggId) {
      const n = incubCount(s, owns);
      while (s.incub.length < n) s.incub.push(null);
      const slot = s.incub.findIndex((x, i) => !x && i < n);
      if (slot < 0) return { ok: false, why: ['All incubators are busy', 'Alla kläckare är upptagna'] };
      const i = s.eggs.findIndex((e) => e.id === eggId); if (i < 0) return { ok: false };
      const egg = s.eggs.splice(i, 1)[0];
      s.incub[slot] = { egg, t0: Date.now(), dur: eggDur(egg) };
      sound('place'); emit('incubate', slot); return { ok: true, slot };
    },
    speedUp(slot) {
      const x = s.incub[slot]; if (!x) return { ok: false };
      const left = x.t0 + x.dur - Date.now(); if (left <= 0) return { ok: true };
      const cost = hatchNowCost(s, left);
      if (s.amber < cost) return { ok: false, why: ['Not enough amber', 'För lite bärnsten'], amber: true };
      s.amber -= cost; if (!cost) s.hoppat = true; x.dur = Date.now() - x.t0; return { ok: true };
    },
    // → { ok, res: { ok, sp, mut, dino } }
    hatch(slot) {
      const x = s.incub[slot]; if (!x || Date.now() < x.t0 + x.dur) return { ok: false };
      s.incub[slot] = null;
      const r = hatchRoll(x.egg);
    r.eggKind = x.egg.kind;
      if (r.ok) {
        const d = { id: s.nextId++, sp: r.sp, sex: r.sex, mut: r.mut, grow: 0, enc: 0, x: 0, y: 0, dir: 1, hunger: 0.3, happy: 0.6, name: dinoName(r.sp), born: s.day };
        s.dinos.push(d);
        s.stats.hatched++;
        const ord = RARITY[SPECIES[r.sp].rar].ord;
        const first = !s.seen[r.sp];
        s.seen[r.sp] ||= {}; const was = s.seen[r.sp][r.mut || 'n']; s.seen[r.sp][r.mut || 'n'] = 1;
        addXp(15 + ord * 20 + (first ? 40 : 0) + (r.mut ? 30 : 0));
        if (first) s.research.rp += 15 + ord * 10;
        r.dino = d; r.first = first; r.newMut = r.mut && !was;
        bokBel();
      } else {
        const ord = RARITY[SPECIES[r.sp].rar].ord;
        s.research.rp += 10 + ord * 10; s.amber += 2;
      }
      return { ok: true, res: r };
    },
    place(dinoId, encId) {
      const d = s.dinos.find((q) => q.id === dinoId), e = s.encs.find((q) => q.id === encId);
      if (!d || !e) return { ok: false };
      if (e.fence < SPECIES[d.sp].fence) return { ok: false, why: ['Needs a stronger fence: {0}', 'Behöver starkare staket: {0}'], arg: FENCES[SPECIES[d.sp].fence].n };
      d.enc = e.id; d0 = d; const [px, py] = randomSpot(e); d0 = null; d.x = px; d.y = py; d.st = 'idle'; d.stT = 1;
      computeEnv(); sound('kvitter'); checkPair(e); return { ok: true };
    },
    unplace(dinoId) { const d = s.dinos.find((q) => q.id === dinoId); if (!d) return { ok: false }; d.enc = 0; computeEnv(); return { ok: true }; },
    sell(dinoId) {
      const i = s.dinos.findIndex((q) => q.id === dinoId); if (i < 0) return { ok: false };
      const d = s.dinos[i], v = Math.round(SPECIES[d.sp].price * (d.grow < 1 ? 0.5 : 1) * (d.mut ? 2 : 1));
      s.dinos.splice(i, 1); earn(v, null, null, true); computeEnv(); sound('cash'); return { ok: true, v };
    },
    hire(role) {
      if (!s.objs.some((o) => o.k === 'staff_hut') && s.staff.length >= 2) return { ok: false, why: ['Build a staff hut to hire more', 'Bygg en personalstuga för att anställa fler'] };
      if (role === 'scientist' && !s.objs.some((o) => o.k === 'lab')) return { ok: false, why: ['Build the lab first', 'Bygg labbet först'] };
      const cost = STAFF[role].wage * 3;
      if (!spend(cost)) return { ok: false, why: ['Not enough coins', 'För lite mynt'], money: true };
      s.staff.push({ id: s.nextId++, role, name: dinoName() }); syncWalkers(); sound('hire'); return { ok: true };
    },
    fire(staffId) { s.staff = s.staff.filter((p) => p.id !== staffId); syncWalkers(); return { ok: true }; },
    research(id) {
      const r = RESEARCH.find((q) => q.id === id); if (!r || s.research.done.includes(id)) return { ok: false };
      if (s.lvl < r.lvl) return { ok: false, why: ['Unlocks at park level {0}', 'Låses upp på parknivå {0}'], arg: r.lvl };
      if (r.need && !s.research.done.includes(r.need)) return { ok: false, why: ['Research the step before first', 'Forska fram steget före först'] };
      if (s.research.rp < r.rp) return { ok: false, why: ['Not enough research points', 'För lite forskningspoäng'] };
      s.research.rp -= r.rp; s.research.done.push(id);
      if (r.egg) s.eggs.push({ id: 'e' + (s.nextEgg++), kind: r.egg, sure: true });
      addXp(Math.round(r.rp / 4)); sound('research'); emit('researched', r); return { ok: true };
    },
    shopStep(id, d) {
      const o = s.objs.find((q) => q.id === id); if (!o || !BUILD[o.k]?.sell) return { ok: false };
      o.step = Math.max(-2, Math.min(2, (o.step || 0) + d)); return { ok: true, pris: shopPrice(o) };
    },
    shopUp(id) {
      const o = s.objs.find((q) => q.id === id); if (!o || !BUILD[o.k]?.sell || (o.lvl || 1) >= KIOSK_MAX) return { ok: false };
      const c = sim.shopUpCost(o);
      if (!spend(c)) return { ok: false, why: ['Not enough coins', 'För lite mynt'], money: true };
      o.lvl = (o.lvl || 1) + 1; o.lagt = (o.lagt || 0) + c; sound('place'); s.stats.built = (s.stats.built || 0) + 1; addXp(10); emit('shopUp', o); return { ok: true, lvl: o.lvl };
    },
    entry(v) { s.entry = Math.max(0, Math.min(99, Math.round(v))); return { ok: true }; },
    buyEgg(kind) {
      const E = EGG_SHOP[kind]; if (!E) return { ok: false };
      if (kind === 'mutant' && !s.research.done.includes('r_mutant')) return { ok: false, why: ['Research the mutation lab first', 'Forska fram mutationslabbet först'] };
      if (E.event === 'vinter' && !vinterNu()) return { ok: false, why: ['Only in winter', 'Bara på vintern'] };
      if (E.event === 'eld' && !eventNu('eld')) return { ok: false, why: ['Only during Volcano Week', 'Bara under Vulkanveckan'] };
      if (s.amber < E.amber) return { ok: false, why: ['Not enough amber', 'För lite bärnsten'], amber: true };
      s.amber -= E.amber; s.eggs.push({ id: 'e' + (s.nextEgg++), kind, sure: true }); sound('buy'); return { ok: true };
    },
    claimGoal() {
      const G = GOALS[s.goalIdx]; if (!G || !s.goalDone) return { ok: false };
      give(G.reward); s.goalIdx++; s.goalDone = false; addXp(20); return { ok: true, reward: G.reward };
    },
  };
  function give(r) {
    if (r.cash) earn(r.cash, null, null, true);
    if (r.amber) s.amber += r.amber;
    if (r.egg) for (let i = 0; i < (r.eggN || 1); i++) s.eggs.push({ id: 'e' + (s.nextEgg++), kind: r.egg, sure: true });
    // gratis bygglappar (Frostpaketets julmarknad): byggs utan kostnad, och även efter vintern
    // forskning som ingår i ett köp (startpaketets stenmurar, r2p3): klar direkt, utan forskningspoäng
    if (r.research) for (const id of r.research) if (!s.research.done.includes(id)) { s.research.done.push(id); const q = RESEARCH.find((x) => x.id === id); if (q) emit('researched', q); }
    if (r.gratis) { s.gratis ||= {}; for (const [k, n] of Object.entries(r.gratis)) s.gratis[k] = (s.gratis[k] || 0) + n; }
  }
  sim.give = give;
  // utgrävningarna (rapport 2, r2s1) går genom act, så att «för lite mynt» visas som vanligt
  const dig = makeDig(sim);
  A.digSend = (site) => { const r = dig.send(site); if (r.ok) { sound('buy'); emit('digSend', site); } return r; };
  A.digHome = () => dig.hemNu();
  A.digClaim = () => { const r = dig.claim(); if (r.ok) { sound('research'); emit('digClaim', r); } return r; };
  sim.A = A;
  sim.act = (name, ...args) => {
    const r = A[name] ? A[name](...args) : { ok: false };
    if (r && !r.ok && r.why && !r.quiet) emit('nope', r);
    if (r && r.ok) emit('acted', { name, args });
    return r;
  };

  // ---------- borta: parken tjänar en del medan spelet är stängt ----------
  sim.offline = function () {
    const away = (Date.now() - (s.lastSeen || Date.now())) / 1000;
    s.lastSeen = Date.now();
    if (away < 120) return null;
    // en sparfil från före 1.3.11 har inte lastDrift än: då räknas förra dagen som förut
    const perSec = Math.max(0, s.stats.lastDrift ?? (s.stats.lastIncome || 0) - (s.stats.lastCost || 0)) / DAY_SEC;
    const capH = offlineCapH(s), sec = Math.min(away, capH * 3600);
    const cash = Math.round(perSec * sec * BORTA_ANDEL);
    // vad som hänt i parken medan man var borta
    const now = Date.now();
    const eggs = s.incub.filter((x) => x && now >= x.t0 + x.dur).length;
    const nests = s.objs.filter((o) => o.k === 'nest' && o.egg).length;
    const hungry = s.encs.filter((e) => s.dinos.some((d) => d.enc === e.id) && !s.objs.some((o) => o.k === 'trough' && o.enc === e.id && o.amt > 0)).length;
    const guests = s.stats.guestsNow || 0;
    const out = { cash: cash > 20 ? cash : 0, sec: away, capH, capped: away > capH * 3600, eggs, nests, hungry, guests: away >= 600 ? guests : 0 };
    return out.cash || eggs || nests ? out : null;
  };

  computeEnv(); computeRating(); syncWalkers();
  // första sekunderna: några gäster direkt så att parken lever
  return sim;
}
