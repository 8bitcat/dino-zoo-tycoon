// Utgrävningar (rapport 2, r2s1): från parknivå 4 skickar spelaren ett grävteam till en av tre platser. Teamet är borta i
// riktig tid (1, 3 eller 8 timmar, även när appen är stängd) och kommer tillbaka med forskning, ägg och bärnsten.
// En notis säger till när teamet är hemma (notify.js). Ett team åt gången. «Hem nu» kostar bärnsten, som i kläckeriet.
// Läget ligger i sparfilen: s.dig = { site, t0, dur, told } eller null, s.digN = antal hemkomna team.
export const DIG_LVL = 4;
const H = 3600000;
export const SITES = {
  desert: { n: ['Desert', 'Öknen'], ter: 'ter_sand', h: 1, cost: 300, finds: 'research amber' },
  swamp: { n: ['Swamp', 'Träsket'], ter: 'ter_mud', h: 3, cost: 800, finds: 'egg amber' },
  cliffs: { n: ['Cliffs', 'Klipporna'], ter: 'ter_rock', h: 8, cost: 2000, finds: 'egg amber research' },
};
export const SITE_IDS = Object.keys(SITES);
export const digOpen = (s) => (s.lvl || 1) >= DIG_LVL;
export const digLeft = (s, now = Date.now()) => (s.dig ? s.dig.t0 + s.dig.dur - now : 0);
export const digReady = (s, now = Date.now()) => !!s.dig && digLeft(s, now) <= 0;
export const digDone = (s) => (s.dig ? s.dig.t0 + s.dig.dur : 0);
// bärnsten för att hämta hem teamet direkt: 1 per påbörjade 4 minuter, med mängdrabatt på långa tider (Öknen 15, Träsket 38,
// Klipporna 76). Fynden ger alltid mindre bärnsten än så, så att mynt inte kan bli bärnsten.
export const hemNuCost = (s, now = Date.now()) => { const m = digLeft(s, now) / 60000; return Math.max(1, Math.min(Math.ceil(m / 4), Math.ceil(Math.pow(Math.max(0, m), 0.7)))); };

// fynden slumpas när teamet kommer hem. rnd kan bytas ut i prov.
export function rollFinds(site, s, rnd = Math.random) {
  const lvl = s.lvl || 1, mut = s.research?.done?.includes('r_mutant');
  if (site === 'desert') return { rp: 20 + lvl * 5, amber: rnd() < 0.3 ? 5 : 0 };
  if (site === 'swamp') return { egg: 'mystery', amber: rnd() < 0.4 ? 10 : 5 };
  return { egg: mut && rnd() < 0.4 ? 'mutant' : 'mystery', amber: 25, rp: 30 + lvl * 5 };
}

// sim = parkens simulering (sim.act-mönstret: { ok, why })
export function makeDig(sim) {
  const s = () => sim.s;
  return {
    send(site, now = Date.now()) {
      const S = s(), P = SITES[site]; if (!P) return { ok: false };
      if (!digOpen(S)) return { ok: false, why: ['Unlocks at park level {0}', 'Låses upp på parknivå {0}'], arg: DIG_LVL };
      if (S.dig) return { ok: false, why: ['The team is already out digging', 'Teamet är redan ute och gräver'] };
      if (S.cash < P.cost) return { ok: false, why: ['Not enough coins', 'För lite mynt'], money: true };
      S.cash -= P.cost; S.stats.costDay = (S.stats.costDay || 0) + P.cost;
      S.dig = { site, t0: now, dur: P.h * H };
      return { ok: true };
    },
    hemNu(now = Date.now()) {
      const S = s(); if (!S.dig) return { ok: false };
      if (digReady(S, now)) return { ok: true };
      const c = hemNuCost(S, now);
      if (S.amber < c) return { ok: false, why: ['Not enough amber', 'För lite bärnsten'], amber: true };
      S.amber -= c; S.dig.dur = now - S.dig.t0; return { ok: true };
    },
    claim(now = Date.now(), rnd = Math.random) {
      const S = s(); if (!digReady(S, now)) return { ok: false };
      const site = S.dig.site, r = rollFinds(site, S, rnd);
      if (r.rp) S.research.rp += r.rp;
      sim.give({ amber: r.amber, egg: r.egg });
      S.dig = null; S.digN = (S.digN || 0) + 1; sim.addXp?.(15);
      return { ok: true, site, r };
    },
  };
}
