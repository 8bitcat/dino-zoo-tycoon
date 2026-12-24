// Dino Zoo Tycoon – start. En canvas i enhetens egna pixlar. Allt ritas i UI-pixlar med en HELTALSSKALA (aldrig
// bråkskala, aldrig suddigt), så att UI-höjden blir ca 225–250 pixlar. Parken ritas med samma skala × zoom (1–3).
// Scenerna: start → spelet. Ovanpå ligger rutorna i menus.js och guiden i guide.js.
import { eldNu, eldAr } from './eld.js';
import { ui, C, text, tw, nine } from './gui.js';
import { unlockAudio, play, music, regn } from './sound.js';
import { L, LANG } from './i18n.js';
import { newSave, makeSim, fixSave, incubCount } from './sim.js';
import { makeGame } from './game.js';
import { makeMenus, makeStart, setStartRenderer } from './menus.js';
import { drawWorld, markBorn } from './render.js';
import { VERSION, STATS_APP, APP_STORE_ID, BUNDLE, KEY } from './config.js';
import { startaAppuppdatering } from './appupdate.js';
import { happyMoment } from './rate.js';
import { owns, bindGive, kop, PRODUCTS } from './kop.js';
import { startShop } from './shop.js';
import { startNotify, canAsk } from './notify.js';
import { makeGuide } from './guide.js';
import { startSamspel } from './samspel.js';
import { SPECIES, RARITY, FOODS } from './data.js';
import { vinterNu, vinterAr } from './vinter.js';
import { addEnc, addObj, interior } from './world.js';
import { kolla as gcKolla } from './gamecenter.js';

startaAppuppdatering();   // tidigt: Capgo vill ha notifyAppReady inom 15 s

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
let S = 4, dpr = 1;
const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right);padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
document.body.appendChild(probe);
let lastSafe = -1;
function safeInset() {
  const cs = getComputedStyle(probe);
  let m = Math.max(parseFloat(cs.paddingLeft) || 0, parseFloat(cs.paddingRight) || 0);
  const native = !!window.Capacitor?.isNativePlatform?.();
  if (!m && native && window.innerWidth / window.innerHeight > 1.9) m = 50;
  return m;
}
// hemlinjen nederst (21 pt i liggande läge på iPhone med Face ID): byggpanelen och målraden läggs ovanför den
function safeBottom() {
  let b = parseFloat(getComputedStyle(probe).paddingBottom) || 0;
  if (!b && window.Capacitor?.isNativePlatform?.() && window.innerWidth / window.innerHeight > 1.9) b = 21;
  return b;
}
function resize() {
  dpr = window.devicePixelRatio || 1;
  const cw = Math.round(window.innerWidth * dpr), ch = Math.round(window.innerHeight * dpr);
  canvas.width = cw; canvas.height = ch;
  canvas.style.width = window.innerWidth + 'px'; canvas.style.height = window.innerHeight + 'px';
  S = Math.max(1, Math.floor(Math.min(ch / 225, cw / 470)));
  ui.S = S; ui.W = Math.floor(cw / S); ui.H = Math.floor(ch / S);
  const m = safeInset(), b = safeBottom(); lastSafe = m + b * 1000;
  ui.safeL = ui.safeR = Math.ceil(m * dpr / S);
  ui.safeB = Math.ceil(b * dpr / S);
}
setInterval(() => { if (safeInset() + safeBottom() * 1000 !== lastSafe) resize(); }, 500);

// ---------- sparningen ----------
const SAVE = KEY + '.save', PROG = KEY + '.prog';
const readJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full eller privat */ } };
const prog = readJSON(PROG, { days: [], sessions: 0, happy: 0 });
prog.sessions = (prog.sessions || 0) + 1;
function serialize(s) { const o = { ...s }; delete o._W; return o; }

const G = {
  s: null, sim: null, game: null, menus: null, scene: null, sceneName: null,
  st8(h, extra) { try { window.stats8?.h(h, extra); } catch { /* ingen statistik */ } },
  persist() { if (!G.s) return; G.s.lastSeen = Date.now(); writeJSON(SAVE, serialize(G.s)); writeJSON(PROG, prog); },
  load() {
    let s = readJSON(SAVE, null);
    const fresh = !s || s.v !== 1;
    if (fresh) { s = newSave(); G._ny = true; }   // spel_start skickas först när Spela trycks (rapportens del 34)
    G.s = fixSave(s);
    G.sim = makeSim(G.s, {
      owns, L, sound: play,
      researchBoost: () => 1,
      // regnskuren kommer bara i ens egen park, efter guiden och från parknivå 2
      regnOk: () => G.sceneName === 'game' && !G.guide?.active && G.s.lvl >= 2,
      // rymningslarmet: i ens egen park, efter guiden, från parknivå 3 och när ingen ruta är öppen
      escOk: () => G.sceneName === 'game' && !G.guide?.active && G.s.lvl >= 3 && !G.menus.open,
      on: (ev, a) => G.onSim(ev, a),
    });
    bindGive((r) => { G.sim.give(r); G.persist(); });   // spara genast: köpet är redan bokfört och kan inte ges igen
    if (!fresh) { const off = G.sim.offline(); if (off) G.pendingOffline = off; }
    return fresh;
  },
  play() {
    if (!G.s) G.load();
    if (G.sceneName === 'start') { if (G._ny) { G.st8('spel_start'); G._ny = false; } G.st8('spela'); }
    G.goto('game');
    if (G.pendingOffline) { G.menus.show('offline', G.pendingOffline); G.pendingOffline = null; }
    G.guide.maybeStart();
    G.maybeStarter();
    G.maybeVinter();
    G.maybeEld();
  },
  // vinterparken: välkomstrutan en gång per vinter, när guiden är klar (rapportens del 26)
  // högst ett erbjudande som visar sig självt per spelpass (G._erbjudet): startpaketet först, vintern eller vulkanen nästa gång
  maybeVinter() {
    if (!vinterNu() || !G.guide.isDone() || prog.vinter === vinterAr() || G.sceneName !== 'game' || G._erbjudet) return;
    setTimeout(() => { if (G.menus.open || G.sceneName !== 'game' || G._erbjudet) return; G._erbjudet = true; prog.vinter = vinterAr(); writeJSON(PROG, prog); G.menus.show('vinter'); G.st8('vinter_visad'); }, 1800);
  },
  // Vulkanveckan: välkomstrutan en gång per år (rapport 2, r2s2)
  maybeEld() {
    if (!eldNu() || !G.guide.isDone() || prog.eld === eldAr() || G.sceneName !== 'game' || G._erbjudet) return;
    setTimeout(() => { if (G.menus.open || G.sceneName !== 'game' || G._erbjudet) return; G._erbjudet = true; prog.eld = eldAr(); writeJSON(PROG, prog); G.menus.show('eld'); G.st8('eld_visad'); }, 1800);
  },
  newPark() { localStorage.removeItem(SAVE); G.s = null; G.load(); G.guide.reset(); G.play(); },
  goto(name) {
    G.menus.closeAll();
    G.sceneName = name;
    if (name === 'game') { G.game = makeGame(G); G.scene = G.game; music('dag'); regn(!!G.sim?.regn.pa, true); G.V?.nu(); }
    else if (name === 'visit' && G.visiting) { G.game = makeGame(G, { visit: G.visiting }); G.scene = G.game; music('dag'); regn(false, true); G.V?.nu(); }
    else { G.persist(); G.scene = makeStart(G); music('meny'); regn(false, true); }
    window.__dz.scene = name;
  },
  openPause() { G.menus.show('pause'); },
  openShop(k = null) { G.menus.show('shop', k === 'eggs' ? 'eggs' : null); },
  toast(m, life) { G.game?.toast(m, life); },
  happy(why) { prog.happy = (prog.happy || 0) + 1; happyMoment(why, Math.max(prog.days.length, prog.happy >= 3 ? 3 : 0)); },
  // r2p7: sällsynt eller mutant kläckning, från tredje speltillfället, strax efter att kläckrutan stängts
  happyKlack() { prog.happy = (prog.happy || 0) + 1; happyMoment('klackning', prog.sessions, 700); },
  openUrl(u) { try { window.open(u, '_blank'); } catch { /* ok */ } },
  share() {
    const url = `https://apps.apple.com/app/id${APP_STORE_ID}`;
    const txt = L(['Come and see my dinosaur park in Dino Zoo Tycoon!', 'Kom och titta på min dinosauriepark i Dino Zoo Tycoon!']);
    try { if (window.flerspel8?.dela) { window.flerspel8.dela({ id: APP_STORE_ID, text: txt }); return; } } catch { /* ok */ }
    try { navigator.share?.({ text: txt, url }) ?? navigator.clipboard?.writeText(txt + ' ' + url); } catch { /* ok */ }
  },
  moreGames() { return G._more || []; },
  // efter första kläckningen: notisfrågan (spelets egen ruta först)
  afterFirstWin() { if (canAsk()) setTimeout(() => { if (!G.menus.open) G.menus.show('notis'); else G.notisLater = true; }, 1500); },
  // startpaketet (G2): visar sig självt en gång och finns sedan kvar i butiken till samma pris.
  // Rapport 2 (r2p3): från andra speltillfället efter guiden (förut efter
  // första boägget eller femte starten). Stenmuren ingår nu, så Triceratopsen kan alltid flytta in.
  guideKlar() { if (prog.guideSess == null) { prog.guideSess = prog.sessions; writeJSON(PROG, prog); } },
  maybeStarter() {
    if (owns('starter') || prog.starterShown || !(G.s?.stats.hatched >= 1) || !G.guide.isDone()) return;
    if (prog.guideSess == null) { prog.guideSess = 0; writeJSON(PROG, prog); }   // guiden klar före den här versionen
    if (prog.sessions <= prog.guideSess || G._erbjudet) return;
    G._erbjudet = true;
    prog.starterShown = Date.now(); writeJSON(PROG, prog);
    const visa = (n) => { if (!G.menus.open && G.sceneName === 'game' && !G.visiting) { G.menus.show('starter'); G.st8('erbjudande_visat'); } else if (n < 120) setTimeout(() => visa(n + 1), 1000); };
    setTimeout(() => visa(0), 2500);
  },
  onSim(ev, a) {
    if (ev === 'nope' && window.balans8 && !G.visiting) { if (a.amber) window.balans8.valutaSlut(); if (a.money) window.balans8.ingetAttKopa(); }
    if (ev === 'level' && !G.visiting) window.balans8?.niva(a);
    if (ev === 'nope') { G.game?.toast(a.arg != null ? L(a.why, Array.isArray(a.arg) ? L(a.arg) : a.arg) : a.why); play('fel'); if (a.money && !G.menus.open) { /* kort väg till butiken */ } }
    if (ev === 'pop') G.game?.pop(a);
    // VIP-gästen (rapport 2, r2s4)
    if (ev === 'vipKom') { G.game?.toast(L(['A VIP guest has arrived! They want to see a {0} today. See Tasks.', 'En VIP-gäst har kommit! Hen vill se en {0} i dag. Se Uppdrag.'], L(SPECIES[a].n)), 6); G.st8('vip_kom'); }
    if (ev === 'vipKlar') { play('fanfare'); G.game?.toast(L(['The VIP guest saw the {0}! Collect your reward in Tasks.', 'VIP-gästen fick se {0}! Hämta belöningen i Uppdrag.'], L(SPECIES[a].n)), 6); G.st8('vip_klar'); }
    if (ev === 'level') { play('fanfare'); if (G.game?.levelFx && G.sceneName === 'game') G.game.levelFx(a); else G.menus.show('level', a); G.st8('niva', { niva: a }); G.happy('niva'); }
    if (ev === 'nestEgg') { play('kvitter'); G.game?.toast(a.mut ? L(['A mutant egg in the nest! Tap the nest to collect it.', 'Ett mutantägg i boet! Tryck på boet för att plocka det.']) : L(['A nest has an egg! Tap the nest to collect it.', 'Ett bo har ett ägg! Tryck på boet för att plocka det.'])); if (a.mut) G.st8('mutantagg_bo'); }
    if (ev === 'goal') { play('star'); (G.game?.goalReached || G.game?.afterBuild)?.(L(['Goal reached – tap the goal bar for your reward!', 'Målet nått – tryck på målraden för belöningen!'])); }
    if (ev === 'researched') { G.game?.toast(a.egg ? L(['Research done – a {0} egg is in the hatchery!', 'Forskningen klar – ett {0}-ägg ligger i kläckeriet!'], L(SPECIES[a.egg].n)) : L(['Research done: {0}', 'Forskningen klar: {0}'], L(a.n))); G.st8('forskning'); }
    if (ev === 'diet') G.guideEvent?.(a.ok ? 'diet_ok' : 'diet_no:' + L(SPECIES[a.sp].n));
    if (ev === 'diet') { G.game?.toast(a.ok ? L(['Yum! {0} eats {1}.', 'Mums! {0} äter {1}.'], L(SPECIES[a.sp].n), L(FOODS[a.food].n).toLowerCase()) : L(['{0} sniffs it and walks away. Try another food!', '{0} nosar och går därifrån. Prova en annan mat!'], L(SPECIES[a.sp].n))); }
    if (ev === 'cheer') { if (Math.random() < 0.3) play('cheer'); }
    // matningsshowen (rapportens del 28)
    if (ev === 'show') {
      G.game?.pop({ x: a.x, y: a.y - 6, t: a.vatten ? L(['Water show!', 'Vattenshow!']) : L(['Feeding show!', 'Matningsshow!']), col: a.vatten ? '#a8e4f0' : '#f6d050' });
      if (a.vatten && G.sceneName === 'game' && !G.s.stats.vattenSett) { G.s.stats.vattenSett = 1; G.game?.toast(a.lakt ? L(['Water show! The grandstand fills up and the tips are doubled.', 'Vattenshow! Läktaren fylls och dricksen dubblas.']) : L(['Water show! Build a grandstand by the lagoon for bigger shows.', 'Vattenshow! Bygg en läktare vid lagunen för större shower.']), 5); }
      if (!a.vatten && G.sceneName === 'game' && !G.s.stats.showSett) { G.s.stats.showSett = 1; G.game?.toast(L(['Feeding show! Guests gather when the keeper feeds – and give tips.', 'Matningsshow! Gästerna samlas när djurskötaren matar – och ger dricks.']), 5); }
      G.st8(a.vatten ? 'vattenshow' : 'matningsshow');
    }
    if (ev === 'showSlut' && a.dricks > 0 && G.sceneName === 'game') G.game?.pop({ x: a.x, y: a.y - 6, t: L(['{0} guests gave {1} coins in tips', '{0} gäster gav {1} mynt i dricks'], a.publik, a.dricks), col: '#fff0a0' });
    // Dinobokens belöningar (rapportens del 29): visas när kläckningen är stängd
    if (ev === 'guldstaty' || ev === 'bokBarnsten') {
      const visa = () => {
        if (ev === 'guldstaty') { play('fanfare'); G.game?.toast(L(['Gold statue! You found all mutations of {0}. Place it for free: Build → Guests.', 'Guldstaty! Du har hittat alla mutationer av {0}. Ställ ut den gratis: Bygg → Gäster.'], L(SPECIES[a].n)), 6); G.st8('guldstaty', { art: a }); }
        else { play('star'); G.game?.toast(L(['Dino Book: {0} species! +{1} amber', 'Dinoboken: {0} arter! +{1} bärnsten'], a.n, a.amber), 5); G.st8('bok_barnsten', { arter: a.n }); }
      };
      const vanta = (n) => { if (G.sceneName === 'game' && !G.menus.open && !G.visiting) visa(); else if (n < 120) setTimeout(() => vanta(n + 1), 500); };
      setTimeout(() => vanta(0), 600);
    }
    if (ev === 'safari' && !G.visiting && G.sceneName === 'game') {   // safarijeepen (rapportens del 31)
      if (!G.s.stats.safariSett) { G.s.stats.safariSett = 1; G.game?.toast(L(['The safari jeep is off! Guests ride past the enclosures – and pay for the ticket.', 'Safarijeepen kör! Gästerna åker förbi inhägnaderna – och betalar biljetten.']), 5); }
      G.st8('safari', { n: a.ombord.length });
    }
    if (ev === 'nestPlockat' && !G.visiting && G.s.stats.nestEggs === 1) G.maybeStarter();
    if (ev === 'eggReady' && !G.visiting) G.game?.toast(L(['An egg is ready to hatch! What will it be?', 'Ett ägg är redo att kläckas! Vad blir det?']));
    if (ev === 'fenceUp') markBorn('e' + a.id);
    if (ev === 'escape') { G.game?.toast(L(['{0} got out! Tap it to catch it before the guests panic.', '{0} har rymt! Tryck på den och fånga den innan gästerna får panik.'], a.name), 5); G.game?.center(a.x, a.y - 10); G.st8('rymning'); }
    if (ev === 'caught') { G.game?.toast(a.by === 'player' ? L(['Caught! {0} is back home.', 'Fångad! {0} är hemma igen.'], a.d.name) : a.by === 'keeper' ? L(['The keeper caught {0}.', 'Djurskötaren fångade {0}.'], a.d.name) : L(['{0} walked back home. A happier dino stays inside.', '{0} gick hem själv. En gladare dino stannar inne.'], a.d.name), 4); if (a.by === 'player') play('cheer'); }
    if (ev === 'pair' && !G.visiting) {
      const n = L(SPECIES[a.sp].n);
      G.game?.toast(!a.adult ? L(['A {0} pair! When they are grown up they lay eggs in a nest.', 'Ett {0}-par! När de är vuxna lägger de ägg i ett bo.'], n)
        : a.nest ? L(['The {0} pair is grown up! Keep them happy and an egg comes in the nest.', '{0}-paret är vuxet! Håll dem glada så kommer ett ägg i boet.'], n)
        : G.s.lvl >= 3 ? L(['The {0} pair is grown up! Build a nest in their enclosure to get eggs.', '{0}-paret är vuxet! Bygg ett bo i inhägnaden så får de ägg.'], n)
        : L(['The {0} pair is grown up! Nests unlock at park level 3.', '{0}-paret är vuxet! Bon låses upp på parknivå 3.'], n), 6);
      play('kvitter');
    }
    if (ev === 'grown') { G.game?.toast(L(['{0} is all grown up!', '{0} är fullvuxen!'], a.name)); }
    if (ev === 'day') { G.persist(); }
    // regnskuren (Carl 16 dec)
    if (ev === 'regn' && a.pa) {
      regn(true);
      const tak = G.s.objs.some((o) => o.k === 'bench_roof');
      // under vinterparken faller snö, så lappen säger snöfall (rapport 2, r2u8)
      if (vinterNu()) G.game?.toast(tak ? L(['Snowfall! The guests look for shelter.', 'Snöfall! Gästerna söker skydd.']) : L(['Snowfall! The guests look for shelter. Covered benches keep them warm.', 'Snöfall! Gästerna söker skydd. Bänkar med tak håller dem varma.']), 5);
      else G.game?.toast(tak ? L(['A rain shower! The guests run for cover.', 'En regnskur! Gästerna springer under tak.']) : L(['A rain shower! The guests run for cover. Covered benches keep them dry.', 'En regnskur! Gästerna springer under tak. Bänkar med tak håller dem torra.']), 5);
      G.st8('regnskur');
    }
    if (ev === 'regn' && !a.pa) {
      regn(false); play('cheer');
      G.game?.toast(a.dricks > 0 ? L(['The shower is over! Dry guests tipped you {0} coins.', 'Skuren är över! Torra gäster gav {0} mynt i dricks.'], a.dricks) : L(['The shower is over! The sun is back.', 'Skuren är över! Solen är tillbaka.']), 4);
    }
  },
};
window.__dz = { G, scene: null, prog };
G.menus = makeMenus(G);
G.guide = makeGuide(G);
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));

// ---------- startskärmens levande park ----------
setStartRenderer((c, demo, t) => drawWorld(c, demo.s, demo.sim, demo.cam, ui.W / demo.cam.z, ui.H / demo.cam.z, t, {}));
window.__dz.guide = G.guide;
function makeDemo() {
  const s = newSave(); s.cash = 1e6; s.lvl = 12; s.research.done.push('r_stone', 'r_steel');
  const sim = makeSim(s, { owns: () => false });
  const g = s.objs.find((o) => o.k === 'gate');
  const mk = (x, y, w, h, lv, ter, sps, dec) => {
    const e = addEnc(s, x, y, w, h, lv), i = interior(e);
    if (ter) for (let yy = i.y; yy < i.y + i.h; yy++) for (let xx = i.x; xx < i.x + i.w; xx++) if ((xx * 7 + yy * 3) % 5 < 2) s.tiles[yy * 48 + xx] = ter;
    for (const [k, dx, dy] of dec) { try { addObj(s, k, i.x + dx, i.y + dy); } catch { /* ok */ } }
    for (const sp of sps) { const d = { id: s.nextId++, sp, sex: Math.random() < 0.5 ? 'm' : 'f', grow: 1, enc: e.id, x: (i.x + 1 + Math.random() * (i.w - 2)) * 16, y: (i.y + 1 + Math.random() * (i.h - 2)) * 16, dir: 1, hunger: 0.2, happy: 0.9, name: 'x' }; s.dinos.push(d); }
  };
  mk(g.x - 9, g.y - 13, 8, 7, 1, 3, ['proto', 'proto', 'proto'], [['trough', 1, 1], ['rock_small', 4, 3], ['cactus', 5, 1]]);
  mk(g.x + 4, g.y - 13, 9, 7, 3, 0, ['trike', 'trike'], [['trough', 1, 1], ['bush', 5, 2], ['tree_oak', 6, 4]]);
  mk(g.x - 9, g.y - 5, 8, 6, 2, 4, ['stego', 'stego'], [['tree_conifer', 1, 1], ['fern', 3, 2], ['trough', 5, 1]]);
  for (let x = g.x - 9; x <= g.x + 12; x++) s.tiles[(g.y - 14) * 48 + x] = 1;
  for (const [k, x, y] of [['kiosk_snack', g.x + 5, g.y - 4], ['bench', g.x + 3, g.y - 5], ['bin', g.x + 4, g.y - 5]]) { try { addObj(s, k, x, y); } catch { /* ok */ } }
  s.entry = 5;
  sim.computeEnv(); sim.computeRating();
  return { s, sim, cam: { x: (g.x - 14) * 16, y: (g.y - 15) * 16, z: 1 } };
}

// ---------- rita ----------
let last = performance.now();
const layers = {
  world(cam, f) {
    ctx.save();
    const z = S * cam.z;
    ctx.setTransform(z, 0, 0, z, -Math.round(cam.x * z), -Math.round(cam.y * z));
    ctx.imageSmoothingEnabled = false;
    f(ctx);
    ctx.restore();
  },
  ui(f) { ctx.save(); ctx.setTransform(S, 0, 0, S, 0, 0); ctx.imageSmoothingEnabled = false; f(ctx); ctx.restore(); },
};
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (G.sceneName === 'game' && !document.hidden) window.balans8?.tick(dt);
  gcKolla(G);   // topplistorna (r2s6): bara i appen från bygge 1.1, högst var 15:e s
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#2a1c1e'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ui.begin(); ui.markScrolls(); ui.named.clear();
  try {
    G.scene?.draw(ctx, dt, layers);
    layers.ui((c) => { G.menus.draw(c); G.guide.draw(c, dt); });
  } catch (e) { console.error(e); }
  if (G.notisLater && !G.menus.open) { G.notisLater = false; G.menus.show('notis'); }
  requestAnimationFrame(frame);
}

// ---------- inmatning ----------
const pts = new Map();
let pinch0 = 0, mid0 = null, pinched = false;
const toUi = (e) => [Math.floor(e.clientX * dpr / S), Math.floor(e.clientY * dpr / S)];
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  canvas.setPointerCapture?.(e.pointerId);
  const [x, y] = toUi(e);
  pts.set(e.pointerId, { x, y, sx: x, sy: y });
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); mid0 = [(a.x + b.x) / 2, (a.y + b.y) / 2]; pinched = true; G.scene?.cancelDrag?.(); return; }
  const r = ui.pointerDown(x, y);
  const p = pts.get(e.pointerId);
  p.ui = !!r; p.scroll = ui.scrollAt(x, y); if (p.scroll) p.sy0 = p.scroll.y;
  if (!r && !G.menus.open) G.scene?.pointerDown?.(x, y);
});
canvas.addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId); if (!p) return;
  const [x, y] = toUi(e); p.x = x; p.y = y;
  if (pts.size === 2) {
    const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), mid = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    if (mid0) G.scene?.pan?.(mid[0] - mid0[0], mid[1] - mid0[1]); mid0 = mid;
    if (pinch0 && Math.abs(d - pinch0) > 30) { G.scene?.zoom?.(d > pinch0 ? 1 : -1, mid[0], mid[1]); pinch0 = d; }
    return;
  }
  if (p.scroll) { if (Math.abs(y - p.sy) > 3) p.scrolled = true; p.scroll.y = Math.max(0, Math.min(p.scroll.max, p.sy0 - (y - p.sy))); return; }
  if (!p.ui && !G.menus.open && !pinched) G.scene?.pointerMove?.(x, y);
});
function up(e) {
  const p = pts.get(e.pointerId); if (!p) return;
  pts.delete(e.pointerId);
  if (pinched) { if (!pts.size) { pinched = false; mid0 = null; } return; }
  const [x, y] = toUi(e);
  const moved = Math.abs(x - p.sx) + Math.abs(y - p.sy) > 5;
  if (p.scroll && p.scrolled) return;
  if (p.ui) { if (!moved || p.scroll) ui.tap(p.sx, p.sy); ui.pointerDown(-1, -1); return; }
  if (!G.menus.open) G.scene?.pointerUp?.(x, y);
  ui.pointerDown(-1, -1);
}
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', (e) => { pts.delete(e.pointerId); if (!pts.size) { pinched = false; mid0 = null; } ui.pointerDown(-1, -1); });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = toUi(e); const s = ui.scrollAt(x, y); if (s) { s.y = Math.max(0, Math.min(s.max, s.y + e.deltaY * 0.3)); return; } G.scene?.wheel?.(e.deltaY); }, { passive: false });
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (G.menus.open) G.menus.hide(); else if (G.sceneName === 'game') G.openPause(); }
});

// ---------- appen kommer fram / går undan ----------
document.addEventListener('visibilitychange', () => { if (document.hidden) G.persist(); else if (G.s) { const off = G.sim.offline(); if (off && G.sceneName === 'game') G.menus.show('offline', off); } });
window.addEventListener('pagehide', () => G.persist());
setInterval(() => G.persist(), 15000);
{
  const d = new Date(), k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  if (!prog.days.includes(k)) { prog.days.push(k); if (prog.days.length > 90) prog.days.shift(); }
  writeJSON(PROG, prog);
}

// ---------- Fler spel ----------
async function loadMore() {
  try {
    const list = await window.flerspel8?.hamta?.({ app: STATS_APP, bundle: BUNDLE, reserv: [] });
    // rapport 2 (r2p8): det andra djurparksspelet, Pixel Zoo, står först (Pixel Zoo visar Dino Zoo först)
    const FORST = 'io.eightbitcat.pixelzoo';
    const sorterad = (list || []).slice().sort((a, b) => (b.bundle === FORST) - (a.bundle === FORST));
    G._more = sorterad.map((a) => { const im = new Image(); im.src = a.ikon || a.icon || ''; return { namn: a.namn || a.name, genre: a.genre || '', url: a.url || a.lank, bundle: a.bundle || '', img: im }; });
  } catch { G._more = []; }
}

// ---------- start ----------
try { window.stats8?.start(STATS_APP, { version: VERSION, befintlig: false }); } catch { /* ingen statistik */ }
G.load();
startNotify(G);
startShop(() => G.persist());
G.demo = makeDemo();
G.makeDemoPark = makeDemo;
startSamspel(G);
G.goto('start');
loadMore();
requestAnimationFrame((n) => { last = n; frame(n); });
// testerna
window.__dz.newGame = () => { localStorage.removeItem(SAVE); G.s = null; G.load(); G.play(); };
window.__dz.ui = ui;
