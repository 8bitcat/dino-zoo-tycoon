// foto.js – «Parkbild» (rapportens del 32): en inramad bild av parken med loggan, namnet och parken i siffror, ritad med
// spelets egen drawWorld och förstorad ×3 utan utjämning. Delas som bild med länken till App Store där telefonen kan det,
// annars sparas bilden och länken delas.
import { text, fit, icon, C } from './gui.js';
import { L } from './i18n.js';
import { drawWorld } from './render.js';
import { logo } from './art/ui.js';
import { APP_STORE_ID } from './config.js';
import { TS } from './world.js';

const VW = 360, VH = 228, RAM = 8, FOT = 62, SKALA = 3;
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export function parkFoto(G) {
  const s = G.s, sim = G.sim;
  // parkens mitt: inhägnaderna och byggnaderna (utom entrén), annars entrén
  const pts = [...s.encs.map((e) => [(e.x + e.w / 2) * TS, (e.y + e.h / 2) * TS]), ...s.objs.filter((o) => o.k !== 'gate').map((o) => [(o.x + 1) * TS, (o.y + 1) * TS])];
  const gate = s.objs.find((o) => o.k === 'gate');
  if (!pts.length && gate) pts.push([(gate.x + 1.5) * TS, gate.y * TS]);
  const cx = pts.reduce((a, p) => a + p[0], 0) / Math.max(1, pts.length), cy = pts.reduce((a, p) => a + p[1], 0) / Math.max(1, pts.length);
  const W = VW + RAM * 2, H = VH + RAM + FOT;
  const c = mk(W, H), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.fillStyle = '#7c4a2a'; g.fillRect(0, 0, W, H);   // träram
  g.fillStyle = '#a46a3a'; g.fillRect(1, 1, W - 2, 1); g.fillRect(1, 1, 1, H - 2);
  g.fillStyle = '#fff8ec'; g.fillRect(3, 3, W - 6, H - 6);
  // parken
  const w = mk(VW, VH), wg = w.getContext('2d'); wg.imageSmoothingEnabled = false;
  const cam = { x: Math.round(cx - VW / 2), y: Math.round(cy - VH / 2), z: 1 };
  wg.fillStyle = '#2a1c1e'; wg.fillRect(0, 0, VW, VH);
  wg.save(); wg.translate(-cam.x, -cam.y); drawWorld(wg, s, sim, cam, VW, VH, performance.now() / 1000, { hint: false }); wg.restore();
  g.fillStyle = '#2a1c1e'; g.fillRect(RAM - 1, RAM - 1, VW + 2, VH + 2); g.drawImage(w, RAM, RAM);
  // foten: loggan och parken i siffror
  const fy = VH + RAM + 3;
  g.drawImage(logo(), RAM - 8, fy);
  const tx = RAM + 176, tmax = W - tx - RAM, namn = G.V?.me?.()?.namn;
  text(g, fit(namn ? L(["{0}'s park", '{0}s park'], namn) : L(['My dino park', 'Min dinopark']), tmax, true), tx, fy + 8, { big: true, color: C.ink });
  icon(g, 'star', tx - 3, fy + 17); const rw = text(g, String(s.stats.rating ?? 1), tx + 15, fy + 23, { color: C.ink });
  const arter = Object.keys(s.seen).length;
  text(g, fit('· ' + L(['{0} dinosaurs · {1} species', '{0} dinosaurier · {1} arter'], s.dinos.length, arter), tmax - 20 - rw), tx + 19 + rw, fy + 23, { color: C.ink });
  text(g, fit(L(['{0} guests today · level {1}', '{0} gäster i dag · nivå {1}'], sim.guests.length, s.lvl), tmax), tx, fy + 35, { color: C.ink2 });
  text(g, fit(L(['Dino Zoo Tycoon – free on the App Store', 'Dino Zoo Tycoon – gratis i App Store']), tmax), tx, fy + 47, { color: '#a87020' });
  return c;
}

// förstorad ×3 för delning
export function storFoto(c) {
  const b = mk(c.width * SKALA, c.height * SKALA), g = b.getContext('2d');
  g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, b.width, b.height); return b;
}

// → 'delad' (bild och länk), 'avbruten', eller 'lank' (telefonen kan inte dela bilder: bilden sparas och länken delas)
export async function delaFoto(G, c) {
  const url = `https://apps.apple.com/app/id${APP_STORE_ID}`;
  const txt = L(['Come and see my dinosaur park in Dino Zoo Tycoon!', 'Kom och titta på min dinosauriepark i Dino Zoo Tycoon!']);
  const big = storFoto(c);
  try {
    const blob = await new Promise((r) => big.toBlob(r, 'image/png'));
    const file = blob && new File([blob], 'dino-park.png', { type: 'image/png' });
    if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: `${txt} ${url}` }); return 'delad'; }
  } catch (e) { if (/abort|cancel/i.test(String(e?.name || e?.message))) return 'avbruten'; }
  try { const a = document.createElement('a'); a.href = big.toDataURL('image/png'); a.download = 'dino-park.png'; document.body.appendChild(a); a.click(); a.remove(); } catch { /* ok */ }
  G.share();
  return 'lank';
}
