// DAGENS BELÖNING och sviten (streak). Sju kort, ett per kalenderdag man öppnar parken (DAILY i data.js): mynt,
// bärnsten och ett mysterieägg dag 5 och dag 7. En missad dag tar inte bort något: kortserien fortsätter där man var.
// Bonusen ovanpå är +10 % per hämtad gåva och högst +100 %. En missad dag tar inte bort den heller (gv.tagna), bara
// siffran «dagar i rad» börjar om.
// Läget sparas för sig (dinozoo.gavor), så att «Börja om» inte tar bort sviten.
import { DAILY } from './data.js';
const KEY = 'dinozoo.gavor';
function read() { try { return { ix: 0, last: '', streak: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ix: 0, last: '', streak: 0 }; } }
export const gv = read();
function persist() { try { localStorage.setItem(KEY, JSON.stringify(gv)); } catch { /* ingen lagring */ } }
export const dayKey = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const yesterday = (ms = Date.now()) => { const d = new Date(ms); d.setDate(d.getDate() - 1); return dayKey(d.getTime()); };
export const giftReady = (now = Date.now()) => gv.last !== dayKey(now);
export function streakNow(now = Date.now()) {
  if (gv.last === dayKey(now)) return gv.streak;
  return gv.last === yesterday(now) ? gv.streak : 0;
}
// hämtade gåvor hittills; en spelare från före 1.3.11 börjar på sin bästa svit
const tagna = () => gv.tagna ?? Math.max(gv.best || 0, gv.streak || 0);
export const bonusFor = (streak) => Math.min(1, Math.max(0, streak - 1) * 0.1);
export function preview(now = Date.now()) {
  const ix = gv.ix % 7, card = DAILY[ix], st = giftReady(now) ? streakNow(now) + 1 : gv.streak, b = bonusFor(giftReady(now) ? tagna() + 1 : tagna());
  return { ix, streak: st, bonus: b, cash: card.cash ? Math.round(card.cash * (1 + b)) : 0, amber: card.amber ? Math.round(card.amber * (1 + b)) : 0, egg: card.egg || null };
}
// → vad som gavs, eller null om det redan är taget i dag. give(reward) lägger det i sparfilen.
export function claim(give, now = Date.now()) {
  if (!giftReady(now)) return null;
  const p = preview(now);
  gv.tagna = tagna() + 1; gv.streak = p.streak; gv.last = dayKey(now); gv.ix = (gv.ix + 1) % 7; gv.best = Math.max(gv.best || 0, gv.streak);
  persist();
  give({ cash: p.cash, amber: p.amber, egg: p.egg });
  return p;
}
export const _gavor = { gv, persist };
