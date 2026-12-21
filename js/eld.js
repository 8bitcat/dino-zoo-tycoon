// Vulkanveckan (rapport 2, r2s2 och r2p6): 9–18 januari enligt telefonens klocka, direkt efter vinterparken, så att det
// alltid finns ett event (?eld=1/0 i adressen för prov). Glöd stiger över parken (render.js), eldägget finns i
// äggbutiken (sällsynt eller bättre, ibland Glödkam) och en välkomstruta visas en gång per år. Det man kläcker finns kvar.
import { vinterNu } from './vinter.js';
export const ELD = { m: 0, d0: 9, d1: 18 };
export function eldNu(now = new Date()) {
  const q = typeof location !== 'undefined' ? /[?&]eld=([01])/.exec(location.search) : null;
  if (q) return q[1] === '1';
  return now.getMonth() === ELD.m && now.getDate() >= ELD.d0 && now.getDate() <= ELD.d1;
}
export const eldAr = (now = new Date()) => now.getFullYear();
// är eventet för ett ägg eller en byggnad igång nu?
export const eventNu = (ev) => (!ev ? true : ev === 'vinter' ? vinterNu() : ev === 'eld' ? eldNu() : false);
