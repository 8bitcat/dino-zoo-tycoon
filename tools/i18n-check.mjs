// Kontrollerar js/i18n/<id>.js mot tools/i18n-keys.json.
//   node tools/i18n-check.mjs              sammanfattning per språk (exit 1 vid saknade/fel)
//   node tools/i18n-check.mjs --list de    lista saknade nycklar för de
// Kör tools/i18n-extract.mjs först om nya texter tillkommit.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const IDS = ['de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs'];
const keys = JSON.parse(readFileSync(join(ROOT, 'tools', 'i18n-keys.json'), 'utf8'));
const args = process.argv.slice(2);
const li = args.indexOf('--list');
const listId = li >= 0 ? args[li + 1] : null;
const ph = (s) => (s.match(/\{\d+\}/g) || []).sort().join(',');

let bad = false;
for (const id of IDS) {
  const file = join(ROOT, 'js', 'i18n', id + '.js');
  let tx = {};
  let loadErr = null;
  if (existsSync(file)) {
    try { tx = (await import(pathToFileURL(file).href)).default || {}; } catch (e) { loadErr = e.message; }
  } else loadErr = 'filen saknas';
  const missing = keys.filter((k) => typeof tx[k] !== 'string' || tx[k] === '');
  const errs = [];
  for (const k of keys) {
    if (typeof tx[k] === 'string' && ph(tx[k]) !== ph(k)) errs.push(`${JSON.stringify(k)} -> ${JSON.stringify(tx[k])}`);
  }
  const extra = Object.keys(tx).filter((k) => !keys.includes(k)).length;
  console.log(`${id}: saknas ${missing.length}, platshållarfel ${errs.length}, extra ${extra}${loadErr ? ', LADDNINGSFEL: ' + loadErr : ''}`);
  if (missing.length || errs.length || loadErr) bad = true;
  errs.forEach((e) => console.log('  FEL ' + e));
  if (listId === id) missing.forEach((k) => console.log('  - ' + k));
}
process.exit(bad ? 1 : 0);
