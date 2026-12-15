// Provkör simuleringen utan webbläsare: node tools/sim-prov.mjs [sekunder]
import { newSave, makeSim, fixSave } from '../js/sim.js';
import { GOALS } from '../js/data.js';
const sec = +(process.argv[2] || 900);
const s = fixSave(newSave());
const ev = {};
const sim = makeSim(s, { on: (e, a) => { ev[e] = (ev[e] || 0) + 1; if (e === 'nope') console.log('  nej:', a.why[1]); if (e === 'level') console.log('  nivå', a); }, owns: () => false });
const ok = (r, what) => { console.log((r.ok ? '✓ ' : '✗ ') + what); return r; };
const g = s.objs.find((o) => o.k === 'gate');
console.log('entré', g.x, g.y);
ok(sim.act('enclose', g.x - 8, g.y - 14, 8, 7, 1), 'inhägnad');
const e = s.encs[0];
console.log('grind', JSON.stringify(e.gate));
ok(sim.act('build', 'trough', e.x + 2, e.y + 2), 'foderbord');
ok(sim.act('build', 'nest', e.x + 4, e.y + 2), 'bo');
ok(sim.act('build', 'rock_small', e.x + 5, e.y + 4), 'sten');
sim.act('terrain', e.id, e.x + 1, e.y + 1, 'sand'); sim.act('terrain', e.id, e.x + 2, e.y + 4, 'sand');
for (const egg of [...s.eggs]) { ok(sim.act('incubate', egg.id), 'kläckare ' + egg.kind); }
s.incub[0].dur = 0;
const h = sim.act('hatch', 0); console.log('kläckt', JSON.stringify(h.res && { ok: h.res.ok, sp: h.res.sp, sex: h.res.sex }));
ok(sim.act('place', h.res.dino.id, e.id), 'placera');
ok(sim.act('feed', s.objs.find((o) => o.k === 'trough').id, 'meat'), 'mata kött (fel)');
ok(sim.act('build', 'kiosk_snack', g.x + 3, g.y - 8), 'kiosk');
ok(sim.act('build', 'bin', g.x + 2, g.y - 7), 'soptunna');
ok(sim.act('hire', 'janitor'), 'städare');
let t = 0;
const dt = 1 / 15;
while (t < sec) {
  sim.update(dt); t += dt;
  if (Math.abs(t - 60) < dt / 2) { ok(sim.act('feed', s.objs.find((o) => o.k === 'trough').id, 'fern'), 'mata ormbunkar'); }
  if (Math.abs(t - 70) < dt / 2) { s.incub[0] && (s.incub[0].dur = 0); const h2 = sim.act('hatch', 0); if (h2.ok) ok(sim.act('place', h2.res.dino.id, e.id), 'placera 2'); }
  if (Math.abs(t % 120) < dt / 2) console.log(`t=${t | 0}s dag ${s.day} kassa ${s.cash | 0} gäster ${sim.guests.length}/${sim.targetGuests()} betyg ${s.stats.rating} skräp ${s.litter.length} nivå ${s.lvl} xp ${s.xp | 0} rp ${s.research.rp | 0} dinos ${s.dinos.map((d) => d.sp + ':' + d.happy.toFixed(2) + '/' + d.hunger.toFixed(2)).join(' ')} mål ${GOALS[s.goalIdx]?.id}${s.goalDone ? '✓' : ''}`);
  if (s.goalDone) sim.act('claimGoal');
}
console.log('händelser', JSON.stringify(ev));
console.log('kost känd', JSON.stringify(s.dietKnown), 'fel', JSON.stringify(s.dietWrong));
console.log('bo', JSON.stringify(s.objs.filter((o) => o.k === 'nest').map((o) => o.egg)), 'ägg', s.eggs.length, 'boägg', s.stats.nestEggs);
