// Guiden (grundregel 1c): spelaren GÖR för att komma framåt. Varje steg pekar på en riktig knapp (ui.named),
// resten av skärmen tonas ned och knappen lyser. Steget går vidare först när händelsen kommer (G.guideEvent).
// Hoppa över finns alltid; guiden kan öppnas igen från Inställningar.
import { ui, C, text, para, button, nine, wrap, LH } from './gui.js';
import { L } from './i18n.js';
import { KEY } from './config.js';

const GK = KEY + '.guide';
const STEPS = [
  { // 1. kläckeriet
    t: ['Welcome to your dino park! Tap the Hatchery to see your eggs.', 'Välkommen till din dinopark! Tryck på Kläckeriet för att se dina ägg.'],
    to: ['btn_hatchery'], ev: ['open:hatchery'],
    skip: (s) => s.stats.hatched > 0 || s.incub.some(Boolean),
  },
  { // 2. ägget in i kläckaren
    t: ['Tap an egg to put it in the incubator.', 'Tryck på ett ägg för att lägga det i kläckaren.'],
    to: ['egg_0', 'btn_hatchery'], ev: ['incubate'],
    skip: (s) => s.stats.hatched > 0 || s.incub.some(Boolean),
  },
  { // 3. kläck
    t: ['The egg is warming up… When it is ready, tap Hatch!', 'Ägget värms … När det är klart, tryck på Kläck!'],
    to: ['hatch_0', 'btn_hatchery'], ev: ['hatched'],
    skip: (s) => s.stats.hatched > 0,
  },
  { // 4. bygg
    t: ['Your baby needs a home. Tap Build.', 'Ungen behöver ett hem. Tryck på Bygg.'],
    to: ['go_build', 'btn_build'], ev: ['build_open'],
    skip: (s, G) => s.encs.length > 0 || G.game?.mode === 'build',
  },
  { // 5. rita inhägnaden
    t: ['Pick the fence, then drag a box on the ground next to the path.', 'Välj staketet och dra sedan en ruta på marken bredvid vägen.'],
    to: ['tool_enclosure', 'tab_enc', 'btn_build'], ev: ['built:enclosure'], free: ['tool:enclosure'],
    skip: (s) => s.encs.length > 0,
  },
  { // 6. flytta in
    t: ['Move your dino in: Hatchery, your dino, Move in.', 'Flytta in dinon: Kläckeriet, din dino, Flytta in.'],
    to: ['move_in_0', 'wait_0', 'btn_hatchery'], ev: ['placed'],
    skip: (s) => !s.dinos.some((d) => !d.enc),
  },
  { // 7. foderbord (Carl 17 dec, rapportens del 10: guiden slutade innan dinon fått mat)
    t: ['Your dino is hungry! Pick the feeder and tap inside the enclosure.', 'Dinon är hungrig! Välj foderbordet och tryck i inhägnaden.'],
    to: ['go_trough', 'tool_trough', 'tab_enc', 'w_enc'], ev: ['built:trough'], free: ['tool:trough'],
    skip: (s) => !s.encs.some((e) => s.dinos.some((d) => d.enc === e.id)) || s.encs.every((e) => !s.dinos.some((d) => d.enc === e.id) || s.objs.some((o) => o.k === 'trough' && o.enc === e.id)),
  },
  { // 8. gissa maten. Steget går vidare först när dinon äter (rapport 2, r2u3); byggläget stängs (r2u2)
    t: ['Tap the feeder and guess what your dino eats.', 'Tryck på foderbordet och gissa vad dinon äter.'],
    to: ['food_row', 'w_trough', 'w_enc', 'close'], ev: ['diet_ok'], free: ['fed'], play: true,
    skip: (s) => s.dinos.some((d) => d.enc && s.dietKnown?.[d.sp]?.length),
  },
  { // 9. hämta målet på målraden (rapport 2, r2u2: första målet blev liggande ohämtat)
    t: ['Goal reached! Tap the goal bar to collect your reward. It always shows what to do next.', 'Målet är nått! Tryck på målraden för att hämta belöningen. Den visar alltid vad du ska göra härnäst.'],
    to: ['goal'], ev: ['goal_claim'], play: true,
    skip: (s) => !s.goalDone,
  },
];
export const GUIDE_STEPS = STEPS.length;

export function makeGuide(G) {
  let st = (() => { try { return JSON.parse(localStorage.getItem(GK) || 'null') || { done: false }; } catch { return { done: false }; } })();
  const save = () => { try { localStorage.setItem(GK, JSON.stringify(st)); } catch { /* ok */ } };
  const gd = { active: false, i: 0, free: false, t: 0 };

  function next() {
    gd.i++; gd.free = false; gd.t = 0;
    gd.wrong = null;
    while (gd.i < STEPS.length && G.s && STEPS[gd.i].skip(G.s, G)) gd.i++;
    if (gd.i >= STEPS.length) finish(true);
    else {
      G.st8?.('guide_steg', { steg: gd.i + 1 });
      // steg som spelas på kartan: byggläget stängs, så att målraden och inhägnaden syns
      if (STEPS[gd.i].play && G.game?.mode === 'build') G.game.setMode('play');
      if (STEPS[gd.i].to[0] === 'goal') G.menus?.closeAll?.();
    }
  }
  function finish(done) {
    gd.active = false; st.done = true; save();
    G.guideKlar?.();
    G.st8?.(done ? 'guide_klar' : 'guide_hoppad', { steg: gd.i + 1 });
    G.st8?.('intro_klar', { hoppad: done ? 0 : 1, steg: gd.i + 1 });   // tornets tratt läser intro_klar
    if (done) G.toast?.(L(['Well done! Your park is open. Hatch more eggs and build kiosks for the guests.', 'Bra jobbat! Parken är öppen. Kläck fler ägg och bygg kiosker åt gästerna.']), 6);
  }
  gd.maybeStart = () => { if (!st.done && !gd.active) { gd.active = true; gd.i = -1; next(); } };
  gd.isDone = () => st.done;
  gd.reset = () => { st = { done: false }; save(); gd.active = false; };
  gd.restart = () => { st = { done: false }; save(); gd.active = true; gd.i = -1; next(); if (gd.active && G.sceneName !== 'game') G.play(); };
  gd.event = (e) => {
    if (!gd.active) return;
    const s = STEPS[gd.i];
    if (s.ev.includes(e)) next();
    else if (s.free?.includes(e)) { gd.free = true; gd.wrong = null; }
    // fel mat i matsteget: förklara i bubblan och peka på foderbordet igen (r2u3)
    else if (e.startsWith?.('diet_no:') && s.ev.includes('diet_ok')) { gd.wrong = e.slice(8); gd.free = false; gd.t = 0; }
  };
  G.guideEvent = gd.event;
  G.restartGuide = gd.restart;

  gd.draw = (c, dt) => {
    if (!gd.active || G.sceneName !== 'game') return;
    const open = G.menus.open;
    if (open === 'hatch' || open === 'level' || open === 'reward' || open === 'offline' || open === 'notis') return;
    gd.t += dt;
    const step = STEPS[gd.i];
    if (step.skip(G.s, G)) { next(); return; }
    // första knappen i listan som syns just nu
    let tgt = null;
    for (const n of step.to) {
      const r = ui.named.get(n);
      // en knapp i spelets rad (btn_) eller en plats på kartan (w_) räknas inte när en ruta ligger över den
      if (r && !(open && (n.startsWith('btn_') || n.startsWith('w_')))) { tgt = r; break; }
    }
    // i dra-steget: när verktyget är valt släpps marken fri (ingen nedtoning)
    const freeDrag = gd.free;
    if (tgt && !freeDrag) {
      const pad = 2, x = tgt.x - pad, y = tgt.y - pad, w = tgt.w + pad * 2, h = tgt.h + pad * 2;
      c.fillStyle = 'rgba(26,18,20,0.55)';
      c.fillRect(0, 0, ui.W, y); c.fillRect(0, y + h, ui.W, ui.H - y - h); c.fillRect(0, y, x, h); c.fillRect(x + w, y, ui.W - x - w, h);
      // all inmatning utanför knappen stoppas – bara den utpekade knappen och "Hoppa över" fungerar
      const blk = () => {};
      ui.hit(0, 0, ui.W, y, blk, { sound: false, block: true }); ui.hit(0, y + h, ui.W, ui.H - y - h, blk, { sound: false, block: true });
      ui.hit(0, y, x, h, blk, { sound: false, block: true }); ui.hit(x + w, y, ui.W - x - w, h, blk, { sound: false, block: true });
      // lysande ram som pulserar
      const on = Math.floor(gd.t * 3) % 2 === 0;
      c.strokeStyle = on ? C.gold : '#fff8ec'; c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); c.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
      // pil
      const bob = Math.round(Math.sin(gd.t * 6) * 2);
      const below = y < ui.H / 2;
      const ax = x + (w >> 1), ay = below ? y + h + 3 + bob : y - 3 - bob;
      c.fillStyle = C.gold;
      for (let k = 0; k < 5; k++) c.fillRect(ax - k, below ? ay + k : ay - k, k * 2 + 1, 1);
      c.fillStyle = '#2a1c1e';
      c.fillRect(ax - 5, below ? ay + 5 : ay - 5, 11, 1);
    }
    // pratbubblan
    // matsteget: när maten är vald väntar guiden på dinon, och en fel gissning förklaras
    const msg = step.ev.includes('diet_ok') && gd.wrong ? L(['{0} does not eat that. Tap the feeder and try another food – a green ✓ shows when you got it right.', '{0} äter inte det. Tryck på foderbordet och prova en annan mat – en grön ✓ visar när du har hittat rätt.'], gd.wrong)
      : step.ev.includes('diet_ok') && freeDrag ? L(['Close the box and watch your dino walk to the feeder. Does it eat?', 'Stäng rutan och titta när dinon går till foderbordet. Äter den?'])
      : L(step.t);
    const bw = Math.min(220, ui.W - 120), lines = wrap(msg, bw - 12);
    const bh = lines.length * LH.s + 34;
    let bx, by;
    if (tgt && !freeDrag) {
      const below = tgt.y < ui.H / 2;
      bx = Math.max(ui.safeL + 4, Math.min(ui.W - ui.safeR - bw - 60, tgt.x + (tgt.w >> 1) - (bw >> 1)));
      by = below ? tgt.y + tgt.h + 12 : tgt.y - bh - 12;
      by = Math.max(4, Math.min(ui.H - bh - 4, by));
      // bubblan får inte täcka knappen
      if (by < tgt.y + tgt.h && by + bh > tgt.y && bx < tgt.x + tgt.w && bx + bw > tgt.x) bx = tgt.x > ui.W / 2 ? tgt.x - bw - 10 : tgt.x + tgt.w + 10;
    } else { bx = (ui.W - bw) >> 1; by = 30; }
    nine(c, 'tooltip', bx, by, bw, bh);
    para(c, msg, bx + 6, by + 5, bw - 12, { color: C.ink });
    text(c, `${gd.i + 1}/${STEPS.length}`, bx + 6, by + bh - 15, { color: C.ink2 });
    button(c, bx + bw - 78, by + bh - 23, 74, 21, L(['Skip guide', 'Hoppa över']), () => finish(false), { color: 'yellow', big: false, name: 'guide_skip' });
  };
  return gd;
}
