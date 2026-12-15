// Vänmodulens pushtexter (vanner.js), på mottagarens språk (det appen senast skickade i /van/ny eller /van/lage).
// Inget spelnamn här: {spel} och rubriken kommer från env.SPELNAMN (wrangler.toml [vars]), så att Café Tycoon kan
// kopiera filen rakt av. {namn} = avsändarens namn (rentNamn).
//   online  en vän öppnade spelet efter minst 20 minuter borta
//   fraga   någon tryckte på en i spelet och vill bli vän
export const TEXTER = {
  sv: { online: '{namn} är online i {spel}', fraga: '{namn} vill bli din vän i {spel}' },
  en: { online: '{namn} is online in {spel}', fraga: '{namn} wants to be your friend in {spel}' },
  de: { online: '{namn} ist online in {spel}', fraga: '{namn} möchte in {spel} dein Freund sein' },
  fr: { online: '{namn} est en ligne dans {spel}', fraga: '{namn} veut être ton ami dans {spel}' },
  es: { online: '{namn} está en línea en {spel}', fraga: '{namn} quiere ser tu amigo en {spel}' },
  it: { online: '{namn} è online in {spel}', fraga: '{namn} vuole essere tuo amico in {spel}' },
  pt: { online: '{namn} está online em {spel}', fraga: '{namn} quer ser seu amigo em {spel}' },
  nl: { online: '{namn} is online in {spel}', fraga: '{namn} wil je vriend zijn in {spel}' },
  nb: { online: '{namn} er pålogget i {spel}', fraga: '{namn} vil bli vennen din i {spel}' },
  da: { online: '{namn} er online i {spel}', fraga: '{namn} vil være din ven i {spel}' },
  fi: { online: '{namn} on paikalla pelissä {spel}', fraga: '{namn} haluaa ystäväksesi pelissä {spel}' },
  pl: { online: '{namn} jest online w {spel}', fraga: '{namn} chce być twoim znajomym w {spel}' },
  tr: { online: '{namn} {spel} oyununda çevrimiçi', fraga: '{namn} {spel} oyununda arkadaşın olmak istiyor' },
  id: { online: '{namn} sedang online di {spel}', fraga: '{namn} ingin berteman denganmu di {spel}' },
  cs: { online: '{namn} je online v {spel}', fraga: '{namn} chce být tvým přítelem v {spel}' },
};
export const SPRAKEN = Object.keys(TEXTER);

export function text(sprak, slag, varden) {
  const s = TEXTER[sprak] ? sprak : 'en';
  return TEXTER[s][slag].replace(/\{(\w+)\}/g, (m, k) => (k in varden ? String(varden[k]) : m));
}
