// En levande visningspark till butiksbilderna, byggd med spelets egna funktioner (körs i sidan med page.evaluate).
// Fyra inhägnader längs vägarna: Triceratops-flock, Stegosaurus med lera och barrträd, en guld-Tyrannosaurus på sand
// och berg bakom stål, och Velociraptorer (en neon) bakom sten. Kiosker, bänkar, labb och personal. Spolas fram så att
// gäster går runt.
export async function bygg() {
  const W = await import('/js/world.js');
  const D = await import('/js/data.js');
  const { dinoName } = await import('/js/sim.js');
  localStorage.setItem('dinozoo.guide', '{"done":true}');
  window.__dz.newGame();
  const G = window.__dz.G, s = G.s, sim = G.sim;
  Object.assign(s, { lvl: 14, xp: 0, cash: 84250, amber: 340, day: 23, entry: 14 });
  s.research.done = D.RESEARCH.map((r) => r.id);
  s.eggs = [{ id: 'e9', kind: 'mutant' }, { id: 'e10', kind: 'mystery' }, { id: 'e11', kind: 'anky', sure: true, sex: 'f' }];
  s.goalIdx = 9;
  const P = 1;
  const path = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) s.tiles[y * D.MAP_W + x] = P; };
  path(24, 7, 24, 27); path(13, 22, 34, 22); path(13, 14, 34, 14);
  W.rebuild(s);
  const enc = (x, y, w, h, lv, ter, dec) => {
    const e = W.addEnc(s, x, y, w, h, lv), i = W.interior(e);
    for (const [code, f] of ter) for (let yy = i.y; yy < i.y + i.h; yy++) for (let xx = i.x; xx < i.x + i.w; xx++) if (f(xx - i.x, yy - i.y, i)) s.tiles[yy * D.MAP_W + xx] = code;
    W.rebuild(s);
    for (const [k, dx, dy, extra] of dec) { try { if (W.canPlace(s, k, i.x + dx, i.y + dy, e.id, true).ok) W.addObj(s, k, i.x + dx, i.y + dy, extra || {}); } catch { /* ok */ } }
    return e;
  };
  const eA = enc(13, 15, 10, 7, 2, [], [['trough', 1, 0, { food: 'fern', amt: 12 }], ['fern', 5, 0], ['bush', 7, 3], ['tree_oak', 0, 4], ['fern', 3, 4], ['nest', 7, 0, { egg: { kind: 'trike', sure: true } }]]);
  const eB = enc(26, 15, 10, 7, 2, [[4, (x, y) => (x * 3 + y * 5) % 7 < 3]], [['trough', 0, 0, { food: 'fern', amt: 9 }], ['tree_conifer', 6, 0], ['tree_conifer', 7, 3], ['fern', 3, 3], ['bush', 1, 4]]);
  const eC = enc(13, 7, 10, 7, 3, [[3, (x, y) => true], [5, (x, y) => x >= 5 && y <= 1]], [['trough', 1, 0, { food: 'meat', amt: 10 }], ['rock_big', 5, 2], ['cactus', 0, 3], ['tree_palm', 7, 3]]);
  const eD = enc(26, 7, 10, 7, 2, [[2, (x, y) => x >= 5 && y >= 2]], [['trough', 0, 0, { food: 'meat', amt: 6 }], ['tree_palm', 2, 3], ['rock_small', 4, 1], ['fern', 1, 4]]);
  for (const [k, x, y] of [['kiosk_snack', 19, 23], ['kiosk_drink', 16, 23], ['kiosk_ice', 29, 23], ['toilet', 32, 23], ['lab', 13, 24], ['staff_hut', 32, 26],
    ['bench', 21, 23], ['bin', 22, 23], ['bench', 27, 23], ['bin', 25, 21], ['lamp', 23, 21], ['lamp', 25, 13], ['bench', 23, 15], ['bin', 25, 15], ['flowers', 25, 16], ['flowers', 23, 18], ['bench', 25, 19], ['fountain', 29, 27]]) {
    try { if (W.canPlace(s, k, x, y, null, true).ok) W.addObj(s, k, x, y); } catch { /* ok */ }
  }
  W.rebuild(s);
  let id = 1000;
  const dino = (sp, sex, e, mut = null, grow = 1) => { const d = { id: id++, sp, sex, mut, grow, enc: 0, x: 0, y: 0, dir: Math.random() < 0.5 ? 1 : -1, hunger: 0.15, happy: 0.9, name: dinoName(sp), born: 1 }; s.dinos.push(d); sim.act('place', d.id, e.id); };
  dino('trike', 'm', eA); dino('trike', 'f', eA); dino('trike', 'f', eA, null, 0.4);
  dino('stego', 'm', eB); dino('stego', 'f', eB); dino('stego', 'f', eB, 'albino');
  dino('rex', 'm', eC, 'gold');
  dino('raptor', 'm', eD); dino('raptor', 'f', eD, 'neon'); dino('raptor', 'f', eD);
  for (const sp of ['proto', 'compy', 'psitta', 'galli', 'stego', 'trike', 'raptor', 'rex', 'anky', 'dilo', 'para', 'pachy', 'ptera']) s.seen[sp] = { n: 1 };
  s.seen.rex.gold = 1; s.seen.stego.albino = 1; s.seen.raptor.neon = 1; s.seen.trike.crystal = 1;
  for (const sp of ['trike', 'stego']) s.dietKnown[sp] = ['fern']; for (const sp of ['rex', 'raptor']) s.dietKnown[sp] = ['meat'];
  s.dietWrong.trike = ['meat'];
  s.stats.hatched = 31;
  for (const r of ['keeper', 'keeper', 'janitor', 'scientist']) sim.act('hire', r);
  s.incub = [null, null, null];
  const now = Date.now();
  s.incub[0] = { egg: { kind: 'mutant' }, t0: now - 100000, dur: 120000 };
  s.incub[1] = { egg: { kind: 'rex', sure: true }, t0: now - 300000, dur: 200000 };
  sim.computeEnv();
  G.goto('game');
  if (sim.regn) sim.regn.nasta = 1e9;   // inget regn på butiksbilderna (regnskuren kan annars komma under spolningen)
  // spola fram: gästerna kommer in och sprider ut sig
  for (let i = 0; i < 1400; i++) sim.update(0.1);
  for (const d of s.dinos) { d.hunger = 0.15; d.happy = 0.92; }
  s.cash = 84250;
  sim.computeRating?.();
  return [`dinos ${s.dinos.length}`, `gäster ${sim.guests.length}`, `inhägnader ${s.encs.length}`, `föremål ${s.objs.length}`, `betyg ${s.stats.rating}`];
}
