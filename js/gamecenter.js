// Game Center (rapport 2, r2s6): topplistor för parkbetyg, arter, flest gäster samtidigt, parknivå och en veckotävling
// (flest gäster samtidigt den här veckan, börjar om varje måndag). Pluginen är vår egen (app/plugins/game-center, kopierad
// från mobilfabriken) och finns bara i appen från bygge 1.1. I äldre byggen och på webben gör allt här ingenting, så
// självuppdateringen fungerar i alla byggen.
// Topplistorna i App Store Connect: app/tools/asc-gamecenter.mjs (samma id). Betyget skickas ×10 (visas med en decimal).
// Inloggningen frågas först när guiden är klar, så att Apples ruta inte stör början. Poängen skickas när de blivit bättre
// än förra gången (sparat per lista; veckotävlingen per vecka), högst var 15:e sekund.
import { SPECIES_IDS } from './data.js';

export const LISTOR = {
  betyg: 'io.eightbitcat.dinotycoon.lb.rating',
  arter: 'dinotycoon.lb.species',
  gaster: 'dinotycoon.lb.guests',
  niva: 'dinotycoon.lb.level',
  vecka: 'io.eightbitcat.dinotycoon.lb.weekly_guests',
};
const NYCKEL = 'dinozoo.gc';
// veckotävlingen börjar om måndagar 00:00 UTC (första perioden 28 dec 2026, samma som i App Store Connect)
const VECKA0 = Date.UTC(2026, 11, 28), VECKA_MS = 7 * 86400000;
export const veckaNr = (t = Date.now()) => Math.floor((t - VECKA0) / VECKA_MS);

const plugin = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.GameCenter || null : null; } catch { return null; } };
let inloggad = false, fragat = false, senast = 0;
export const gcFinns = () => !!plugin();

export async function loggaIn() {
  const P = plugin(); if (!P || fragat) return inloggad;
  fragat = true;
  try { inloggad = !!(await P.loggaIn())?.inloggad; } catch { inloggad = false; }
  if (inloggad) window.stats8?.h?.('gc_inloggad');
  return inloggad;
}

const lasBasta = () => { try { return JSON.parse(localStorage.getItem(NYCKEL) || '{}') || {}; } catch { return {}; } };
const sparaBasta = (b) => { try { localStorage.setItem(NYCKEL, JSON.stringify(b)); } catch { /* ok */ } };

// vad parken har just nu, per lista
export function poang(s) {
  return {
    betyg: Math.round((s.stats?.rating || 0) * 10),
    arter: SPECIES_IDS.filter((k) => s.seen?.[k]).length,
    gaster: s.stats?.guestsNow || 0,
    niva: s.lvl || 0,
    vecka: s.stats?.guestsNow || 0,
  };
}

// anropas från huvudloopen: skickar det som blivit bättre
export function kolla(G) {
  const P = plugin(); if (!P || !G?.s || G.sceneName !== 'game') return;
  const nu = Date.now(); if (nu - senast < 15000) return;
  senast = nu;
  if (!inloggad) { if (!fragat && G.guide?.isDone?.()) loggaIn(); return; }
  const b = lasBasta(), v = veckaNr(), nya = [];
  if (b.v !== v) { b.v = v; b.vecka = 0; sparaBasta(b); }
  for (const [id, x] of Object.entries(poang(G.s))) if (Number.isFinite(x) && x > 0 && x > (b[id] || 0)) nya.push([id, x]);
  for (const [id, x] of nya) {
    P.skickaPoang({ lista: LISTOR[id], poang: x }).then(() => { const y = lasBasta(); if (id !== 'vecka' || y.v === v) { y[id] = x; sparaBasta(y); } }).catch(() => { /* försöker igen nästa varv */ });
  }
}

export async function visaTopplistor(lista) {
  const P = plugin(); if (!P) return false;
  if (!inloggad) { fragat = false; await loggaIn(); }
  if (!inloggad) return false;
  window.stats8?.h?.('gc_visa');
  try { await P.visa(lista ? { lista: LISTOR[lista] } : {}); return true; } catch { return false; }
}
