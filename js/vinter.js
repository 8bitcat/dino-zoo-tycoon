// Vinterparken (rapportens del 26 / s4): 1 december – 6 januari enligt telefonens klocka (?vinter=1/0 i adressen för prov).
// Snö på marken och fallande snö (render.js), tomteluva på entrén, Julmarknaden i Butiker och vinterägget i äggbutiken
// (alltid mutationen frost, ibland en snöraptor). Det man byggt eller kläckt på vintern finns kvar efteråt.
export const VINTER_SLUT = { m: 0, d: 6 };   // sista dagen (6 januari)
export function vinterNu(now = new Date()) {
  const q = typeof location !== 'undefined' ? /[?&]vinter=([01])/.exec(location.search) : null;
  if (q) return q[1] === '1';
  const m = now.getMonth(), d = now.getDate();
  return m === 11 || (m === VINTER_SLUT.m && d <= VINTER_SLUT.d);
}
// vintersäsongens år (december räknas till sitt år, januari till året innan), för «visa välkomstrutan en gång»
export const vinterAr = (now = new Date()) => now.getMonth() === 11 ? now.getFullYear() : now.getFullYear() - 1;

// marken i snö: gräsets och den låsta skogens färger byts mot snöns ramp (varm gräddvit med lila-grå skuggor).
// Vägar, sand, vatten, träsk och klippor ligger kvar (vägarna är skottade).
const SNO = {
  0xa8d65a: 0xfff8ec, 0x86c04a: 0xf4efe6, 0x67a63e: 0xdcd8de, 0x4c8a36: 0xc0bccc, 0x386c2e: 0xa39eb4,
  0x2f5c2e: 0x8a8498, 0x24482a: 0x726c84,
};
const hx = (r, g, b) => (r << 16) | (g << 8) | b;
export function snoPaMarken(canvas) {
  const g = canvas.getContext('2d'), im = g.getImageData(0, 0, canvas.width, canvas.height), d = im.data;
  const cache = new Map();
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const c = hx(d[i], d[i + 1], d[i + 2]);
    let n = cache.get(c);
    if (n === undefined) {
      n = SNO[c];
      if (n === undefined) {
        const r = d[i], gg = d[i + 1], b = d[i + 2];
        // övriga gröna toner (blandningar i gräset): efter ljushet till snörampen
        if (gg > r + 12 && gg > b + 12) {
          const l = 0.3 * r + 0.59 * gg + 0.11 * b;
          n = l > 185 ? 0xfff8ec : l > 160 ? 0xf4efe6 : l > 130 ? 0xe8e4e6 : l > 105 ? 0xdcd8de : l > 80 ? 0xc0bccc : 0x948eaa;
        } else n = -1;
      }
      cache.set(c, n);
    }
    if (n < 0) continue;
    d[i] = n >> 16; d[i + 1] = (n >> 8) & 255; d[i + 2] = n & 255;
  }
  g.putImageData(im, 0, 0);
}
