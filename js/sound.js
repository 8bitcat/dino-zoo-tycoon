// Ljud och musik: filer gjorda med vår lokala AI (Stable Audio Open för effekterna, ACE-Step för musiken, se
// audio/README.md), spelade med WebAudio. Filerna laddas i bakgrunden efter första trycket. Tills en fil finns, eller
// om den inte går att ladda, spelas det gamla syntljudet som reserv. Inga köpta ljud, inget från molnet.
let ac = null, master = null, sfxBus = null, musicBus = null, muted = false;
const MASTER = 0.9;
// ljud och musik av/på var för sig (inställningarna) – sparas i telefonen
const LJUD_KEY = 'dinozoo.ljud', MUSIK_KEY = 'dinozoo.musik';
let musicOff = false;
try { muted = localStorage.getItem(LJUD_KEY) === 'av'; musicOff = localStorage.getItem(MUSIK_KEY) === 'av'; } catch { /* ingen lagring */ }

// ---------- tabellerna ----------
// spelets namn → { f: fil i audio/sfx/, v: volym 0..1, j: slumpad tonhöjd ±, med: [[annat ljud, fördröjning s]] }
const SFX = {
  click: { f: 'klick', v: 0.45, j: 0.04 },        // knappar och val
  tap: { f: 'tick', v: 0.4, j: 0.05 },            // små steg, flytta något
  open: { f: 'oppna', v: 0.45, j: 0.03 },         // en ruta öppnas
  fel: { f: 'fel', v: 0.55, j: 0.03 },            // går inte
  build: { f: 'bygg', v: 0.55, j: 0.04 },         // något byggs (hammare)
  place: { f: 'stall', v: 0.5, j: 0.06 },         // en sak ställs ut (låda)
  riv: { f: 'riv', v: 0.5, j: 0.04 },             // rivs
  hire: { f: 'anstall', v: 0.5, j: 0.02 },        // någon anställs
  cash: { f: 'kassa', v: 0.5, j: 0.02 },          // pengar in
  coin: { f: 'mynt', v: 0.45, j: 0.05 },
  buy: { f: 'mynt', v: 0.5, j: 0.03, med: [['cash', 0.05]] },
  bell: { f: 'pip', v: 0.4, j: 0 },               // en påminnelse (djungelklocka)
  cure: { f: 'klar', v: 0.5, j: 0.03 },           // något är klart (ägget är redo att kläckas)
  truck: { f: 'dorr', v: 0.4, j: 0.05 },          // grinden till inhägnaden
  research: { f: 'forskning', v: 0.5, j: 0 },     // något är färdigforskat
  report: { f: 'betyg', v: 0.55, j: 0 },          // parkens betyg (trumvirvel)
  star: { f: 'stjarna', v: 0.55, j: 0 },          // en stjärna (glittrande klang)
  gift: { f: 'gava', v: 0.55, j: 0 },             // dagens belöning
  fanfare: { f: 'niva', v: 0.55, j: 0 },          // ny parknivå
  roar: { f: 'vral', v: 0.5, j: 0.08 },            // stor dinosaurie
  kvitter: { f: 'kvitter', v: 0.45, j: 0.1 },      // en unge flyttar in
  chew: { f: 'tugg', v: 0.3, j: 0.1 },             // äter
  crack: { f: 'agg_knack', v: 0.55, j: 0.06 },     // skalet knakar
  hatch: { f: 'klack', v: 0.6, j: 0, med: [['jingel', 0.8]] },   // ägget kläcks, sedan kläckjingeln
  jingel: { f: 'music/klack', v: 0.4, j: 0 },      // kläckjingeln (ACE-Step), inget syntljud om den saknas
  mutant: { f: 'mutant', v: 0.5, j: 0 },           // en mutant!
  splash: { f: 'plask', v: 0.4, j: 0.08 },
  fence: { f: 'staket', v: 0.5, j: 0.05 },         // staket byggs
  cheer: { f: 'jubel', v: 0.35, j: 0.05 },         // gäster jublar
  bin: { f: 'sop', v: 0.35, j: 0.08 },
};
const LOOPS = {};
// Bakgrundsmusiken (Carl 16 dec: «för stressiga … låtar i bakgrunden»): lugna slingor på -20 LUFS. v 0,13 lägger
// musiken på ~-38,6 LUFS i högtalaren, minst 6 LU under effekterna (median av deras högsta M: -32 LUFS, se
// tools/musik-prov.mjs). Pizzerians låtar låg på -26 LUFS, alltså över effekterna. Kvällslåten spelas i parken 18–06.
const MUSIC = { dag: { f: 'dag', v: 0.13 }, kvall: { f: 'kvall', v: 0.13 }, meny: { f: 'meny', v: 0.13 } };
const kvall = () => { const q = /[?&]kvall=([01])/.exec(location.search); if (q) return q[1] === '1'; const h = new Date().getHours(); return h >= 18 || h < 6; };

// ---------- laddning ----------
const buf = {};            // nyckel → AudioBuffer (null = gick inte att ladda)
const pending = {};
const url = (p) => new URL(p, document.baseURI).href;
function decode(ab) {      // Safari äldre än 14.1 har bara callback-varianten
  return new Promise((res, rej) => { const p = ac.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
}
function load(key, path) {
  if (key in buf) return Promise.resolve(buf[key]);
  if (pending[key]) return pending[key];
  // iPhone: Capacitors filserver svarar ljudfiler med status 0 (ok = false) fast filen kom (APPLE-FEL.md, Beacon Beat 5c97e93).
  return (pending[key] = fetch(url(path)).then((r) => { if ((!r.ok && r.status !== 0)) throw new Error(r.status); return r.arrayBuffer(); })
    .then(decode).then((b) => (buf[key] = b)).catch(() => (buf[key] = null)));
}
const sfxKey = (f) => 's_' + f, musKey = (f) => 'm_' + f;
// f är ett namn i audio/sfx/, eller 'music/klack' för en jingel som ligger bland musiken
const loadSfx = (f) => load(sfxKey(f), f.includes('/') ? `audio/${f}.m4a` : `audio/sfx/${f}.m4a`);
const loadMusic = (n) => load(musKey(MUSIC[n].f), `audio/music/${MUSIC[n].f}.m4a`);
function preload() {
  // önskad låt och ångans slinga först, sedan effekterna en i taget, sist den andra låten; inget blockerar spelet
  const first = want && MUSIC[want] ? loadMusic(want === 'dag' && kvall() ? 'kvall' : want) : Promise.resolve();
  first.then(() => Promise.all(Object.values(LOOPS).map((l) => loadSfx(l.f))))
    .then(() => [...new Set(Object.values(SFX).map((s) => s.f))].reduce((p, f) => p.then(() => loadSfx(f)), Promise.resolve()))
    .then(() => Promise.all(Object.keys(MUSIC).map(loadMusic)));
}

// ---------- grund ----------
export function unlockAudio() {
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = muted ? 0 : MASTER; master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = 0.36; sfxBus.connect(master);   // som förut (0,32) med volymtabellen
      musicBus = ac.createGain(); musicBus.gain.value = musicOff ? 0 : 1; musicBus.connect(master);
      preload();
      if (want) { const w = want; want = null; curName = null; music(w); }
    }
    if (ac.state === 'suspended' && !document.hidden) ac.resume();
  } catch { /* inget ljud */ }
}
export function setMuted(m) {
  muted = !!m;
  try { localStorage.setItem(LJUD_KEY, muted ? 'av' : 'pa'); } catch { /* ingen lagring */ }
  if (master) master.gain.setTargetAtTime(muted ? 0 : MASTER, ac.currentTime, 0.03);
}
export const isMuted = () => muted;
export function setMusicOff(m) {
  musicOff = !!m;
  try { localStorage.setItem(MUSIK_KEY, musicOff ? 'av' : 'pa'); } catch { /* ingen lagring */ }
  if (musicBus) musicBus.gain.setTargetAtTime(musicOff ? 0 : 1, ac.currentTime, 0.05);
}
export const isMusicOff = () => musicOff;
// i bakgrunden (appen lämnad, skärmen släckt) ska inget låta
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  try { if (document.hidden) ac.suspend(); else ac.resume(); } catch { /* ok */ }
});

// ---------- syntljuden (reserv) ----------
function tone(f0, f1, dur, type = 'square', vol = 0.5, delay = 0) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(sfxBus); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, vol = 0.3, hp = 800, delay = 0) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay, n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t0);
}
const SYNTH = {
  roar: () => { tone(140, 70, 0.6, 'sawtooth', 0.25); noise(0.5, 0.15, 200); },
  kvitter: () => { tone(1800, 2400, 0.06, 'triangle', 0.2); tone(2000, 2600, 0.06, 'triangle', 0.2, 0.09); },
  chew: () => { noise(0.05, 0.12, 900); noise(0.05, 0.12, 900, 0.12); },
  crack: () => { noise(0.06, 0.35, 2500); tone(900, 500, 0.05, 'square', 0.15); },
  hatch: () => { noise(0.1, 0.3, 2000); [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.22, 0.1 + i * 0.08)); },
  mutant: () => [1047, 1319, 1568, 2093, 1568, 2093].forEach((f, i) => tone(f, f * 1.01, 0.16, 'sine', 0.18, i * 0.07)),
  splash: () => noise(0.25, 0.2, 1200),
  fence: () => { [0, 0.14].forEach((d) => { noise(0.04, 0.3, 400, d); tone(220, 160, 0.05, 'square', 0.18, d); }); },
  cheer: () => noise(0.6, 0.08, 1500),
  bin: () => noise(0.08, 0.15, 600),
  click: () => tone(660, 520, 0.05, 'square', 0.25),
  tap: () => tone(880, 880, 0.03, 'square', 0.18),
  open: () => { noise(0.05, 0.12, 3000); tone(523, 784, 0.08, 'triangle', 0.2); },
  fel: () => { tone(220, 200, 0.12, 'square', 0.3); tone(170, 150, 0.16, 'square', 0.3, 0.1); },
  build: () => { [0, 0.12, 0.24].forEach((d) => { noise(0.05, 0.3, 300, d); tone(180, 120, 0.06, 'square', 0.2, d); }); },
  place: () => { noise(0.04, 0.2, 600); tone(300, 220, 0.06, 'triangle', 0.2); },
  riv: () => { noise(0.35, 0.3, 200); tone(200, 60, 0.3, 'sawtooth', 0.12); },
  hire: () => { tone(523, 523, 0.07, 'square', 0.2); tone(659, 659, 0.07, 'square', 0.2, 0.07); tone(784, 784, 0.12, 'square', 0.2, 0.14); },
  cash: () => { tone(1320, 1320, 0.1, 'square', 0.18); tone(1760, 1760, 0.3, 'triangle', 0.2, 0.08); },
  coin: () => { tone(988, 988, 0.06, 'square', 0.25); tone(1319, 1319, 0.14, 'square', 0.25, 0.06); },
  buy: () => { tone(523, 523, 0.05, 'square', 0.22); tone(784, 784, 0.08, 'square', 0.22, 0.05); },
  bell: () => { for (let i = 0; i < 6; i++) { tone(1568, 1500, 0.09, 'square', 0.12, i * 0.09); } },
  cure: () => { tone(784, 784, 0.07, 'triangle', 0.22); tone(1175, 1175, 0.12, 'triangle', 0.22, 0.07); tone(1568, 1568, 0.16, 'triangle', 0.18, 0.15); },
  sick: () => { tone(500, 380, 0.15, 'triangle', 0.15); tone(420, 300, 0.2, 'triangle', 0.15, 0.12); },
  research: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.1, 'triangle', 0.22, i * 0.07)),
  report: () => [392, 523, 659, 784].forEach((f, i) => tone(f, f, 0.14, 'square', 0.2, i * 0.1)),
  star: () => { tone(1047, 1047, 0.08, 'square', 0.22); tone(1568, 1568, 0.2, 'triangle', 0.22, 0.08); },
  gift: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.25, i * 0.09)),
  fanfare: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'square', 0.25, i * 0.12)),
  // rastvaktens visselpipa och slagsmålsmolnet (bara syntljud, lågt)
  whistle: () => { tone(2350, 2500, 0.12, 'triangle', 0.08); tone(2500, 2300, 0.18, 'triangle', 0.08, 0.13); },
  fight: () => { [0, 0.09, 0.2, 0.3].forEach((d) => noise(0.05, 0.12, 500, d)); tone(180, 120, 0.08, 'square', 0.06, 0.15); },
};

// ---------- effekter ----------
const last = {};
function playFile(name, delay) {   // true om filen spelades (eller ljudet är av), annars tar syntljudet över
  const s = SFX[name]; if (!s) return false;
  const b = buf[sfxKey(s.f)]; if (!b) return false;
  if (muted) return true;
  const now = ac.currentTime; if (last[name] && now - last[name] < 0.04) return true; last[name] = now;
  const src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = b; src.playbackRate.value = 1 + (Math.random() * 2 - 1) * (s.j || 0); g.gain.value = s.v;
  src.connect(g); g.connect(sfxBus); src.start(now + delay);
  for (const [n, d] of s.med || []) play(n, { delay: delay + d });
  return true;
}
// play('deg') … ; opts.delay i sekunder
export function play(name, opts = {}) {
  try {
    if (!ac || muted) return;
    const d = opts.delay || 0;
    if (playFile(name, d)) return;
    if (d > 0) setTimeout(() => { try { SYNTH[name]?.(); } catch { /* inget ljud */ } }, d * 1000);
    else SYNTH[name]?.();
  } catch { /* inget ljud */ }
}

// ---------- slingor ----------
const loops = {};          // namn → { src, g, synth }
function trimLoop(src, b) { // AAC kan ha tystnad i början/slutet; hoppa över den så att slingan inte klickar
  const x = b.getChannelData(0), eps = 1e-4; let a = 0, e = x.length - 1;
  while (a < e && Math.abs(x[a]) < eps) a++; while (e > a && Math.abs(x[e]) < eps) e--;
  if (e - a > b.sampleRate * 0.5) { src.loopStart = a / b.sampleRate; src.loopEnd = (e + 1) / b.sampleRate; }
  return src.loopStart || 0;
}
function synthCrackle() {  // reserv för ångröret: lågt brus
  const sr = ac.sampleRate, b = ac.createBuffer(1, sr * 2, sr), x = b.getChannelData(0); let y = 0;
  for (let i = 0; i < x.length; i++) { y = 0.97 * y + 0.03 * (Math.random() * 2 - 1); x[i] = y * 3 + (Math.random() < 0.0008 ? (Math.random() - 0.5) : 0); }
  return b;
}
// loop('anga', 1) medan mjölken ångas, loop('anga', 0) annars
export function loop(name, level = 1) {
  if (!ac) return;
  const L0 = LOOPS[name]; if (!L0) return;
  let L = loops[name];
  const b = buf[sfxKey(L0.f)];
  if (!L && level <= 0) return;
  if (!L || (L.synth && b)) {   // starta, eller byt reserven mot filen när den har laddats
    const g = L?.g || ac.createGain();
    if (!L) { g.gain.value = 0; g.connect(sfxBus); }
    if (L?.src) try { L.src.stop(ac.currentTime + 0.05); } catch { /* ok */ }
    const src = ac.createBufferSource(); src.buffer = b || synthCrackle(); src.loop = true; src.connect(g);
    src.start(0, b ? trimLoop(src, b) : 0);
    L = loops[name] = { src, g, synth: !b };
  }
  const v = Math.max(0, Math.min(1, level)) * (L.synth ? 0.05 : L0.v);
  if (L.lv !== v) { L.g.gain.setTargetAtTime(v, ac.currentTime, 0.15); L.lv = v; }
}
function quietLoops() { for (const n in loops) loop(n, 0); }

// ---------- musik ----------
let want = null, cur = null, curName = null, token = 0, spelar = null;
const FADE = 1.2;
// music('dag') i skolan, music('meny') i menyerna; byter med övertoning och slingar utan glapp
export function music(name) {
  if (name && !MUSIC[name]) name = null;
  quietLoops();            // ny scen: slingorna tystnar
  if (!ac) { want = name; return; }
  if (name === curName) return;
  curName = name; const my = ++token, t = ac.currentTime;
  if (cur) {
    const o = cur; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + FADE);
    try { o.src.stop(t + FADE + 0.05); } catch { /* ok */ }
    cur = null; spelar = null;
  }
  if (!name) return;
  // parken på kvällen: kvällslåten, eller dagslåten om kvällslåten inte finns
  const lat = name === 'dag' && kvall() ? 'kvall' : name;
  loadMusic(lat).then((b) => (b || lat === name ? b : loadMusic(name))).then((b) => {
    if (!b || my !== token) return;
    spelar = b === buf[musKey(MUSIC[lat].f)] ? lat : name;
    const src = ac.createBufferSource(), g = ac.createGain(), t0 = ac.currentTime;
    src.buffer = b; src.loop = true;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(MUSIC[name].v, t0 + FADE);
    src.connect(g); g.connect(musicBus); src.start(t0, trimLoop(src, b)); cur = { src, g };
  });
}

// för testerna: vilka filer som laddats och vilka som inte gick
window.__ctSound = {
  status: () => ({
    ctx: !!ac, muted, musicOff, music: curName, spelar, musikBus: musicBus ? musicBus.gain.value : 0, musikV: cur ? cur.g.gain.value : 0, master: master ? master.gain.value : 0,
    loaded: Object.keys(buf).filter((k) => buf[k]), failed: Object.keys(buf).filter((k) => !buf[k]),
    loops: Object.fromEntries(Object.entries(loops).map(([n, L]) => [n, L.lv || 0])),
    loopSynth: Object.fromEntries(Object.entries(loops).map(([n, L]) => [n, L.synth])),
  }),
};
