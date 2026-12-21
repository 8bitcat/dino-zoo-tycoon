// Dagens tre uppdrag (rapportens del 24, s2): tre små uppdrag per dag som ger bärnsten, och en bonus när alla tre är klara.
// Bygger på räknare i sparfilen (stats.feeds, stats.built, stats.earned m.fl.): uppdragets framsteg = räknaren nu minus
// räknaren när dagens uppdrag skapades. Uppdragen följer telefonens datum, så de byts vid midnatt.
import { SPECIES, NORMAL_SPECIES, RARITY, RESEARCH } from './data.js';
export const QUEST_AMBER = 5, QUEST_BONUS = 10;
const dagNu = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const r5 = (n) => Math.max(5, Math.round(n / 5) * 5);
// k = räknaren, abs = framsteget är räknarens värde (inte skillnaden), ok = finns i parken just nu
const POOL = [
  { id: 'hatch', n: ['Hatch an egg', 'Kläck ett ägg'], icon: 'egg', k: (s) => s.stats.hatched || 0, mal: () => 1 },
  { id: 'feed', n: ['Fill the feeders {0} times', 'Fyll foderborden {0} gånger'], icon: 'trough', k: (s) => s.stats.feeds || 0, mal: () => 3, ok: (s) => s.objs.some((o) => o.k === 'trough') },
  { id: 'build', n: ['Build {0} things', 'Bygg {0} saker'], icon: 'build', k: (s) => s.stats.built || 0, mal: () => 3 },
  { id: 'guests', n: ['Have {0} guests at once', 'Ha {0} gäster samtidigt'], icon: 'guest', abs: true, k: (s) => s.stats.guestsNow || 0, mal: (s) => r5(Math.max(10, (s.stats.guestsNow || 0) * 1.2 + 3)) },
  { id: 'earn', n: ['Earn {0} coins', 'Tjäna {0} mynt'], icon: 'coin', k: (s) => s.stats.earned || 0, mal: (s) => Math.max(500, Math.round((s.stats.lastIncome || 0) * 0.5 / 100) * 100) },
  { id: 'nest', n: ['Collect an egg from a nest', 'Plocka ett ägg från ett bo'], icon: 'nest', k: (s) => s.stats.nestEggs || 0, mal: () => 1, ok: (s) => s.objs.some((o) => o.k === 'nest') && s.encs.length > 0 },
  { id: 'research', n: ['Research something new', 'Forska fram något nytt'], icon: 'research', k: (s) => s.research.done.length, mal: () => 1, ok: (s) => s.objs.some((o) => o.k === 'lab') },
  { id: 'clean', n: ['Empty {0} bins', 'Låt {0} soptunnor tömmas'], icon: 'bin', k: (s) => s.stats.emptied || 0, mal: () => 3, ok: (s) => s.staff.some((p) => p.role === 'janitor') && s.objs.some((o) => o.k === 'bin') },
];
const hsh = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
// dagens uppdrag, skapas vid första anropet för dagen
export function quests(s) {
  const dag = dagNu();
  if (s.quests?.dag === dag) return s.quests;
  const ok = POOL.filter((q) => !q.ok || q.ok(s));
  const val = ['hatch'];   // kläcka finns alltid: spelets kärna
  let h = hsh(dag + s.created);
  while (val.length < 3 && val.length < ok.length) { const q = ok[h % ok.length]; h = Math.imul(h, 1103515245) + 12345 >>> 0; if (!val.includes(q.id)) val.push(q.id); }
  s.quests = { dag, sett: false, bonus: false, list: val.map((id) => { const q = POOL.find((x) => x.id === id); return { id, bas: q.abs ? 0 : q.k(s), mal: q.mal(s), hamtad: false }; }) };
  return s.quests;
}
export const questDef = (id) => POOL.find((q) => q.id === id);
export function questProg(s, q) { const d = questDef(q.id); return Math.min(q.mal, Math.max(0, d.k(s) - q.bas)); }
export const questDone = (s, q) => questProg(s, q) >= q.mal;
// något att hämta (pricken på knappen), eller nya uppdrag som inte setts
export function questDot(s) { const Q = quests(s), V = s.vip; if (V?.sp && V.klar && !V.hamtad && V.dag === dagNu()) return true; return !Q.sett || Q.list.some((q) => !q.hamtad && questDone(s, q)) || (!Q.bonus && Q.list.every((q) => q.hamtad)); }

// ---------- VIP-gästen (rapport 2, r2s4) ----------
// En gång per dag (från parknivå 3) kommer en gäst med hög hatt som vill se en art som inte finns i parken. Finns arten i en
// inhägnad före midnatt: 15 bärnsten och en halv stjärna på betyget resten av dagen. Önskemålet byts vid midnatt.
export const VIP_AMBER = 15, VIP_LVL = 3;
const iPark = (s, sp) => s.dinos.some((d) => d.sp === sp && d.enc);
// arten som önskas: helst en som går att forska fram nu, annars en av de sällsyntheter nivån räcker till
function vipArt(s, h) {
  const maxOrd = s.lvl < 5 ? 0 : s.lvl < 9 ? 1 : s.lvl < 14 ? 2 : s.lvl < 19 ? 3 : 4;
  const forsk = RESEARCH.filter((r) => r.egg && s.lvl >= r.lvl && !iPark(s, r.egg)).map((r) => r.egg);
  const rar = NORMAL_SPECIES.filter((k) => RARITY[SPECIES[k].rar].ord <= maxOrd && !iPark(s, k));
  const pool = forsk.length && h % 3 ? forsk : rar.length ? rar : forsk;
  return pool.length ? pool[h % pool.length] : null;
}
export function vip(s) {
  if ((s.lvl || 1) < VIP_LVL) return null;
  const dag = dagNu();
  if (s.vip?.dag !== dag) { const sp = vipArt(s, hsh(dag + s.created + 'vip')); s.vip = sp ? { dag, sp, klar: false, hamtad: false } : { dag, sp: null }; }
  if (!s.vip.sp) return null;
  if (!s.vip.klar && iPark(s, s.vip.sp)) s.vip.klar = true;
  return s.vip;
}
export const vipBonus = (s) => (s.vip?.klar && s.vip.dag === dagNu() ? 0.5 : 0);
export const vipKvar = () => { const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0); return m - d; };
