// Språk: 15 st (samma som Hollowmere och Frostline). All text i spelet är par [engelska, svenska]; L() väljer.
// Övriga 13 språk ligger i js/i18n/<id>.js som { 'engelsk text': 'översättning' } och laddas vid start.
// Saknas en översättning visas engelskan. {0}, {1} byts mot argument.
export const LANGS = [
  ['en', 'English'], ['sv', 'Svenska'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano'],
  ['pt', 'Português'], ['nl', 'Nederlands'], ['nb', 'Norsk'], ['da', 'Dansk'], ['fi', 'Suomi'], ['pl', 'Polski'],
  ['tr', 'Türkçe'], ['id', 'Bahasa Indonesia'], ['cs', 'Čeština'],
];
const IDS = LANGS.map((l) => l[0]);
const KEY = 'dinozoo.sprak';
function pick() {
  try { const q = new URLSearchParams(location.search).get('lang'); if (IDS.includes(q)) return q; } catch { /* ok */ }
  try { const s = localStorage.getItem(KEY); if (IDS.includes(s)) return s; } catch { /* ok */ }
  const navs = (typeof navigator !== 'undefined' && (navigator.languages?.length ? navigator.languages : [navigator.language])) || [];
  for (const l of navs) {
    const b = String(l || '').toLowerCase().split('-')[0];
    const id = b === 'no' || b === 'nn' ? 'nb' : b === 'in' ? 'id' : b;
    if (IDS.includes(id)) return id;
  }
  return 'en';
}
export let LANG = typeof window !== 'undefined' ? pick() : 'en';
let TX = {};
async function load(id) {
  if (id === 'en' || id === 'sv') return {};
  try { return (await import(`./i18n/${id}.js`)).default || {}; } catch (e) { console.warn('språket saknas:', id, e?.message); return {}; }
}
TX = await load(LANG);
export const langName = (id = LANG) => (LANGS.find((l) => l[0] === id) || LANGS[0])[1];
export async function setLang(id, spara = true) {
  if (!IDS.includes(id)) id = 'en';
  TX = await load(id);
  LANG = id;
  if (spara) try { localStorage.setItem(KEY, LANG); } catch { /* ok */ }
}
// testerna samlar engelska texter som saknar översättning
export const MISS = new Set();
export function L(p, ...a) {
  let s;
  if (Array.isArray(p)) {
    if (LANG === 'sv') s = p[1] ?? p[0];
    else if (LANG === 'en') s = p[0];
    else { s = TX[p[0]]; if (s == null) { s = p[0]; MISS.add(p[0]); } }
    // «hud|Build»: samma engelska ord med en egen översättning (kort ord under en knapp). Prefixet visas aldrig.
    s = s.replace(/^[a-z]+\|/, '');
  } else s = String(p ?? '');
  a.forEach((v, i) => { s = s.split(`{${i}}`).join(String(v)); });
  return s;
}
// liten bokstav mitt i en mening (tyskans substantiv behåller stor bokstav)
export const lower = (s) => (LANG === 'de' ? String(s) : String(s).toLowerCase());
// tal med tusentalsavgränsare
export const num = (n) => { const s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, LANG === 'en' ? ',' : ' '); return (n < 0 ? '-' : '') + s; };
