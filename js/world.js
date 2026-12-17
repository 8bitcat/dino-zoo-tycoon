// Kartan: rutor (mark), köpt mark, föremål, inhägnader och vägnätet. Rena funktioner på sparfilen s plus ett
// uppslag (W) som byggs om efter varje ändring (rebuild). Inga ritningar här.
import { MAP_W, MAP_H, START_LAND, LAND_PLOT, BUILD, FENCES, landCost } from './data.js';

export const T = { GRASS: 0, PATH: 1, WATER: 2, SAND: 3, MUD: 4, ROCK: 5 };
export const TER_CODE = { grass: 0, water: 2, sand: 3, mud: 4, rock: 5 };
export const TER_NAME = ['grass', 'path', 'water', 'sand', 'mud', 'rock'];
export const TS = 16;
export const idx = (x, y) => y * MAP_W + x;
export const inMap = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
const PW = Math.ceil(MAP_W / LAND_PLOT), PH = Math.ceil(MAP_H / LAND_PLOT);
export const plotOf = (x, y) => Math.floor(y / LAND_PLOT) * PW + Math.floor(x / LAND_PLOT);
export const PLOTS_W = PW, PLOTS_H = PH;

// ---------- ny karta ----------
export function newMap(s) {
  s.tiles = new Array(MAP_W * MAP_H).fill(T.GRASS);
  s.plots = [];
  for (let py = START_LAND.y / LAND_PLOT; py < (START_LAND.y + START_LAND.h) / LAND_PLOT; py++)
    for (let px = START_LAND.x / LAND_PLOT; px < (START_LAND.x + START_LAND.w) / LAND_PLOT; px++) s.plots.push(py * PW + px);
  s.objs = []; s.encs = []; s.nextId = 1;
  const gx = START_LAND.x + START_LAND.w / 2 - 1, gy = START_LAND.y + START_LAND.h - 2;
  addObj(s, 'gate', gx, gy);
  // väg från entrén uppåt och en tvärgata
  for (let y = gy - 1; y >= gy - 9; y--) s.tiles[idx(gx + 1, y)] = T.PATH;
  for (let x = gx - 6; x <= gx + 8; x++) s.tiles[idx(x, gy - 6)] = T.PATH;
  addObj(s, 'hatchery', gx + 3, gy - 2 - 1);
  // lite natur på den köpta marken
  for (const [k, x, y] of [['park_tree', gx - 3, gy - 1], ['flowers', gx - 1, gy - 1], ['flowers', gx + 3, gy], ['park_tree', gx + 7, gy - 1], ['bin', gx + 2, gy - 4]]) if (canPlace(s, k, x, y, null, true).ok) addObj(s, k, x, y);
  return s;
}

// ---------- uppslaget ----------
// W.occ[i] = föremålets id (eller 0), W.enc[i] = inhägnadens id (staket + insida), W.fence[i] = inhägnadens id om rutan är staket
export function rebuild(s) {
  const n = MAP_W * MAP_H;
  const W = { occ: new Int32Array(n), enc: new Int32Array(n), fence: new Int32Array(n), owned: new Uint8Array(n), byId: new Map(), encById: new Map(), ver: (s._wver = (s._wver || 0) + 1) };
  const plots = new Set(s.plots);
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (plots.has(plotOf(x, y))) W.owned[idx(x, y)] = 1;
  for (const o of s.objs) {
    W.byId.set(o.id, o);
    const b = BUILD[o.k];
    for (let j = 0; j < (b.fh || 1); j++) for (let i = 0; i < (b.fw || 1); i++) if (inMap(o.x + i, o.y + j)) W.occ[idx(o.x + i, o.y + j)] = o.id;
  }
  for (const e of s.encs) {
    W.encById.set(e.id, e);
    for (let y = e.y; y < e.y + e.h; y++) for (let x = e.x; x < e.x + e.w; x++) {
      W.enc[idx(x, y)] = e.id;
      if (x === e.x || y === e.y || x === e.x + e.w - 1 || y === e.y + e.h - 1) W.fence[idx(x, y)] = e.id;
    }
  }
  // grindar: den staketruta som har en väg utanför (helst nederkanten)
  for (const e of s.encs) e.gate = findGate(s, W, e);
  s._W = W;
  return W;
}
export const Wof = (s) => s._W || rebuild(s);

function findGate(s, W, e) {
  const cands = [];
  for (let x = e.x + 1; x < e.x + e.w - 1; x++) { cands.push([x, e.y + e.h - 1, 0, 1]); cands.push([x, e.y, 0, -1]); }
  for (let y = e.y + 1; y < e.y + e.h - 1; y++) { cands.push([e.x, y, -1, 0]); cands.push([e.x + e.w - 1, y, 1, 0]); }
  for (const [x, y, dx, dy] of cands) if (inMap(x + dx, y + dy) && isWalk(s, W, x + dx, y + dy)) return { x, y, ox: x + dx, oy: y + dy };
  return null;
}

// var grinden hamnar om man ritar en inhägnad här (förhandsvisningen när man drar)
export function previewGate(s, x, y, w, h) { return findGate(s, Wof(s), { x, y, w, h }); }

// gäster och personal går på vägar och genom entrén
export function isWalk(s, W, x, y) {
  if (!inMap(x, y)) return false;
  const i = idx(x, y);
  if (s.tiles[i] === T.PATH && !W.occ[i] && !W.enc[i]) return true;
  const o = W.occ[i] && W.byId.get(W.occ[i]);
  return !!(o && o.k === 'gate' && x === o.x + 1);
}

// ---------- vägsökning (BFS på rutor) ----------
// → lista av [x, y] från start (exkl.) till närmaste mål, eller null. goal(x, y) → true för mål.
export function findPath(s, sx, sy, goal, maxN = 4000) {
  const W = Wof(s);
  const prev = new Int32Array(MAP_W * MAP_H).fill(-1);
  const q = [idx(sx, sy)]; prev[q[0]] = q[0];
  let head = 0, hit = -1;
  while (head < q.length && head < maxN) {
    const c = q[head++], cx = c % MAP_W, cy = (c / MAP_W) | 0;
    if (goal(cx, cy) && c !== q[0]) { hit = c; break; }
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (!inMap(nx, ny)) continue;
      const ni = idx(nx, ny);
      if (prev[ni] >= 0 || !isWalk(s, W, nx, ny)) continue;
      prev[ni] = c; q.push(ni);
    }
  }
  if (hit < 0) return goal(sx, sy) ? [] : null;
  const out = [];
  for (let c = hit; c !== q[0]; c = prev[c]) out.push([c % MAP_W, (c / MAP_W) | 0]);
  return out.reverse();
}
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// rutor bredvid ett föremål eller en inhägnad som går att gå på
export function spotsAround(s, x0, y0, w, h) {
  const W = Wof(s), out = [];
  for (let x = x0; x < x0 + w; x++) { out.push([x, y0 + h]); out.push([x, y0 - 1]); }
  for (let y = y0; y < y0 + h; y++) { out.push([x0 - 1, y]); out.push([x0 + w, y]); }
  return out.filter(([x, y]) => isWalk(s, W, x, y));
}
export function objSpots(s, o) { const b = BUILD[o.k]; return spotsAround(s, o.x, o.y, b.fw || 1, b.fh || 1); }
export const encSpots = (s, e) => spotsAround(s, e.x, e.y, e.w, e.h);

// ---------- placering ----------
// → { ok, why } (why = [en, sv])
export function canPlace(s, k, x, y, encId = null, free = false) {
  const W = Wof(s), b = BUILD[k];
  if (!b) return { ok: false, why: ['Unknown', 'Okänt'] };
  const fw = b.fw || 1, fh = b.fh || 1;
  let inEnc = null;
  for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
    const X = x + i, Y = y + j;
    if (!inMap(X, Y)) return { ok: false, why: ['Outside the map', 'Utanför kartan'] };
    const n = idx(X, Y);
    if (!W.owned[n]) return { ok: false, why: ['Buy this land first', 'Köp marken först'] };
    if (W.occ[n]) return { ok: false, why: ['Something is in the way', 'Något står i vägen'] };
    if (W.fence[n]) return { ok: false, why: ['A fence is in the way', 'Ett staket står i vägen'] };
    if (k !== 'path' && s.tiles[n] === T.PATH) return { ok: false, why: ['Not on the path', 'Inte på vägen'] };
    if (W.enc[n]) { if (inEnc !== null && inEnc !== W.enc[n]) return { ok: false, why: ['Something is in the way', 'Något står i vägen'] }; inEnc = W.enc[n]; }
    else if (inEnc) return { ok: false, why: ['Must be inside one enclosure', 'Måste stå i en inhägnad'] };
    if (k !== 'path' && s.tiles[n] === T.WATER && b.cat !== 'enc') return { ok: false, why: ['Not in water', 'Inte i vattnet'] };
  }
  if (b.cat === 'enc' && !inEnc) return { ok: false, why: ['Place it inside an enclosure', 'Ställ den i en inhägnad'] };
  if (b.cat !== 'enc' && inEnc) return { ok: false, why: ['Not inside an enclosure', 'Inte i en inhägnad'] };
  if (k === 'path' && inEnc) return { ok: false, why: ['Not inside an enclosure', 'Inte i en inhägnad'] };
  if (k === 'path' && s.tiles[idx(x, y)] === T.PATH) return { ok: false, why: ['Already a path', 'Redan väg'] };
  if (!free && s.cash < b.cost) return { ok: false, why: ['Not enough coins', 'För lite mynt'], money: true };
  return { ok: true, enc: inEnc };
}
export function addObj(s, k, x, y, extra = {}) {
  const o = { id: s.nextId++, k, x, y, ...extra };
  s.objs.push(o);
  rebuild(s);
  const W = s._W, e = W.enc[idx(x, y)];
  if (e) o.enc = e;
  if (k === 'nest') o.egg = null;
  if (k === 'trough') { o.food = null; o.amt = 0; }
  if (k === 'bin') o.fill = 0;
  return o;
}
export function removeObj(s, o) { s.objs = s.objs.filter((x) => x !== o); rebuild(s); }

// inhägnad: rektangel x,y,w,h inklusive staketet
export const ENC_MIN = 4, ENC_MAX = 16;
export function encCost(w, h, level) { return (2 * (w + h) - 4) * FENCES[level].cost; }
// starkare staket på en inhägnad som redan står: staketrutorna × prisskillnaden
export function fenceUpgradeCost(e, level) { return (2 * (e.w + e.h) - 4) * Math.max(0, FENCES[level].cost - FENCES[e.fence].cost); }
export function canEnclose(s, x, y, w, h, level) {
  const W = Wof(s);
  if (w < ENC_MIN || h < ENC_MIN) return { ok: false, why: ['Too small (at least 4×4)', 'För liten (minst 4×4)'] };
  if (w > ENC_MAX || h > ENC_MAX) return { ok: false, why: ['Too big', 'För stor'] };
  for (let Y = y; Y < y + h; Y++) for (let X = x; X < x + w; X++) {
    if (!inMap(X, Y)) return { ok: false, why: ['Outside the map', 'Utanför kartan'] };
    const n = idx(X, Y);
    if (!W.owned[n]) return { ok: false, why: ['Buy this land first', 'Köp marken först'] };
    if (W.occ[n] || W.enc[n] || s.tiles[n] === T.PATH) return { ok: false, why: ['Something is in the way', 'Något står i vägen'] };
  }
  const c = encCost(w, h, level);
  if (s.cash < c) return { ok: false, why: ['Not enough coins', 'För lite mynt'], money: true, cost: c };
  return { ok: true, cost: c };
}
export function addEnc(s, x, y, w, h, level) {
  const e = { id: s.nextId++, x, y, w, h, fence: level, gate: null };
  s.encs.push(e);
  for (let Y = y; Y < y + h; Y++) for (let X = x; X < x + w; X++) if (s.tiles[idx(X, Y)] !== T.GRASS && (X === x || Y === y || X === x + w - 1 || Y === y + h - 1)) s.tiles[idx(X, Y)] = T.GRASS;
  rebuild(s);
  return e;
}
export function removeEnc(s, e) {
  s.objs = s.objs.filter((o) => o.enc !== e.id);
  for (let Y = e.y + 1; Y < e.y + e.h - 1; Y++) for (let X = e.x + 1; X < e.x + e.w - 1; X++) s.tiles[idx(X, Y)] = T.GRASS;
  s.encs = s.encs.filter((x) => x !== e);
  rebuild(s);
}
// insidan (utan staket)
export const interior = (e) => ({ x: e.x + 1, y: e.y + 1, w: e.w - 2, h: e.h - 2 });
export function encAt(s, x, y) { const W = Wof(s); return inMap(x, y) ? W.encById.get(W.enc[idx(x, y)]) || null : null; }
export function objAt(s, x, y) { const W = Wof(s); return inMap(x, y) ? W.byId.get(W.occ[idx(x, y)]) || null : null; }

// ---------- mark att köpa ----------
export function buyablePlots(s) {
  const own = new Set(s.plots), out = [];
  for (let p = 0; p < PW * PH; p++) {
    if (own.has(p)) continue;
    const px = p % PW, py = (p / PW) | 0;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => px + dx >= 0 && py + dy >= 0 && px + dx < PW && py + dy < PH && own.has((py + dy) * PW + px + dx))) out.push(p);
  }
  return out;
}
export const nextLandCost = (s) => landCost(s.plots.length - 16);
export function plotRect(p) { return { x: (p % PW) * LAND_PLOT, y: ((p / PW) | 0) * LAND_PLOT, w: LAND_PLOT, h: LAND_PLOT }; }
// den lägsta raden markbitar under entrén köps aldrig (gästerna kommer därifrån)
export const plotBuyable = (p) => ((p / PW) | 0) < PH - 1;
