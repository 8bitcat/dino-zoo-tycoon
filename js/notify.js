// Notiserna (grundregel 4 och 5): lokala påminnelser som får folk att komma tillbaka, och push från vår egen server.
// - Lokala: «Ägget kläcks nu!» när en kläckare blir klar, sviten på kvällen, «parken har tjänat pengar» nästa dag och
//   dagens belöning efter 3 dagar. Högst 2 per dag, aldrig 21–08, inget efter 14 dagar utan appen.
// - Pushkoden skickas till dinotycoon.8bitcat.io (server/), som skickar «vi saknar dig» efter 3, 7 och 14 dagar och
//   «din vän spelar nu» (samspelet, vanner.js). Lov frågas efter första framgången (första kläckningen), aldrig vid start.
// Läget sparas för sig (dinozoo.notis), så att «Börja om» inte frågar om lov igen.
import { L, LANG } from './i18n.js';
import { streakNow, giftReady } from './gavor.js';
import { SERVER } from './config.js';
const KEY = 'dinozoo.notis';
const plugins = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || {} : {}; } catch { return {}; } };
const TESTN = (() => { try { return new URLSearchParams(location.search).has('testnotis'); } catch { return false; } })();
const LN = () => plugins().LocalNotifications || (TESTN ? { checkPermissions: async () => ({ display: 'prompt' }), requestPermissions: async () => ({ display: 'granted' }) } : null);
const PN = () => plugins().PushNotifications || null;
const H = 3600000, DAY = 24 * H;
const IDS = { egg1: 501, egg2: 502, egg3: 503, egg4: 504, streak: 510, tomorrow: 511, back3: 512, dig: 520 };
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
function read() { try { return { asked: false, token: '', ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { asked: false, token: '' }; } }
const N = read();
function persistN() { try { localStorage.setItem(KEY, JSON.stringify(N)); } catch { /* ingen lagring */ } }
function allowed(ms) {
  const d = new Date(ms);
  if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); } else if (d.getHours() < 8) d.setHours(9, 0, 0, 0);
  return d.getTime();
}
const at = (daysAhead, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0); return d.getTime(); };
const usualHour = () => Math.min(20, Math.max(9, new Date().getHours()));
// roterande texter, så att samma notis inte kommer varje gång
const TOMORROW = [
  ['Your dinosaurs are waiting – and the guests are queuing!', 'Dinosaurierna väntar – och gästerna köar!'],
  ['The park made money while you were away. Come and collect!', 'Parken har tjänat pengar medan du var borta. Kom och hämta!'],
  ['A nest might have an egg in it today…', 'Kanske ligger det ett ägg i ett bo i dag …'],
];
export function plan(save, now = Date.now()) {
  const out = [];
  if (!save) return out;
  // äggen som kläcks
  (save.incub || []).forEach((x, i) => { if (x && i < 4) { const done = x.t0 + x.dur; if (done > now + 60000) out.push({ id: IDS['egg' + (i + 1)], prio: 0, t: done, body: L(['An egg is ready to hatch! What will it be?', 'Ett ägg är redo att kläckas! Vad blir det?']), noShift: true }); } });
  // grävteamet är hemma (rapport 2, r2s1); på natten flyttas notisen till morgonen
  if (save.dig && !save.dig.told) { const done = save.dig.t0 + save.dig.dur; if (done > now + 60000) out.push({ id: IDS.dig, prio: 0, t: allowed(done), body: L(['Your dig team is back with finds! What did they dig up?', 'Grävteamet är tillbaka med fynd! Vad hittade de?']), noShift: true }); }
  const st = streakNow(now);
  if (!giftReady(now) && st >= 2) out.push({ id: IDS.streak, prio: 1, t: at(1, 18, 30), body: L(['Keep your streak alive: {0} days in a row!', 'Håll sviten vid liv: {0} dagar i rad!'], st) });
  const d = new Date(now).getDate();
  out.push({ id: IDS.tomorrow, prio: 2, t: at(1, usualHour()), body: L(TOMORROW[d % TOMORROW.length]) });
  out.push({ id: IDS.back3, prio: 3, t: at(3, 17), body: L(['Your daily reward is waiting in the park!', 'Dagens belöning väntar i parken!']) });
  for (const n of out) { if (!n.noShift) n.t = allowed(n.t); n.title = 'Dino Zoo Tycoon'; }
  const perDay = new Map(), keep = [];
  for (const n of out.sort((a, b) => a.prio - b.prio)) { const k = new Date(n.t).toDateString(), c = perDay.get(k) || 0; if (n.prio === 0 || c < 2) { perDay.set(k, c + 1); keep.push(n); } }
  return keep.filter((n) => n.t > now && n.t < now + 14 * DAY && (n.prio === 0 ? !((new Date(n.t).getHours()) >= 21 || new Date(n.t).getHours() < 8) : true)).sort((a, b) => a.t - b.t);
}
async function granted() { const ln = LN(); if (!ln) return false; try { return (await ln.checkPermissions())?.display === 'granted'; } catch { return false; } }
async function schedule(save) {
  const ln = LN(); if (!ln || N.on === false || !(await granted())) return;
  try {
    await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }).catch(() => {});
    const list = plan(save);
    if (list.length) await ln.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, extra: { open: 'park' }, schedule: { at: new Date(n.t), allowWhileIdle: true } })) });
  } catch (e) { console.warn('notiser:', e?.message || e); }
}
async function clearLocal() { const ln = LN(); if (!ln) return; try { await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }); } catch { /* ok */ } }
function tellServer() {
  if (!N.token) return;
  try { fetch(SERVER + '/token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: N.token, lang: LANG, tz: new Date().getTimezoneOffset(), on: N.on !== false }) }).catch(() => {}); } catch { /* inget nät */ }
}
let onToken = null;
async function registerPush() {
  const pn = PN(); if (!pn) return;
  try {
    const p = await pn.checkPermissions();
    if (p?.receive === 'prompt') await pn.requestPermissions();
    if ((await pn.checkPermissions())?.receive === 'granted') await pn.register();
  } catch { /* ok */ }
}
// efter första framgången: iOS-rutan en gång (lokala notiser), sedan push
export async function askOnce() {
  const ln = LN(); if (!ln || N.asked) return;
  N.asked = true; persistN();
  try {
    if ((await ln.checkPermissions())?.display === 'prompt') {
      const r = await ln.requestPermissions();
      st8(r?.display === 'granted' ? 'notis_ja' : 'notis_nej');
    }
  } catch { /* ok */ }
  registerPush();
}
export const canAsk = () => !!LN() && !N.asked;
export function startNotify(G) {
  const ln = LN(), pn = PN();
  G.pushTill = () => { if (!N.asked) askOnce(); else registerPush(); };
  if (ln) ln.addListener?.('localNotificationActionPerformed', () => st8('notis_oppnad'));
  if (pn) {
    pn.addListener?.('registration', (tok) => { if (tok?.value) { N.token = tok.value; persistN(); tellServer(); G.V?.token?.(tok.value); } });
    pn.addListener?.('pushNotificationActionPerformed', (a) => { st8('notis_oppnad'); const typ = a?.notification?.data?.typ; if (typ === 'online' || typ === 'fraga') setTimeout(() => G.menus?.show('friends'), 600); });
    if (N.asked) registerPush();
  }
  if (!ln && !pn) return;
  document.addEventListener('visibilitychange', () => { if (document.hidden) schedule(G.s); else { clearLocal(); tellServer(); } });
  clearLocal();
  tellServer();
}
export function declineAsk() { N.asked = true; persistN(); st8('notis_nej'); }
export const notisOn = () => N.asked && N.on !== false;
export function setNotis(on) {
  N.on = !!on; persistN();
  if (on && !N.asked) askOnce(); else if (on) registerPush();
  if (!on) clearLocal();
  tellServer();
}
export const _notis = { N, plan, askOnce };
