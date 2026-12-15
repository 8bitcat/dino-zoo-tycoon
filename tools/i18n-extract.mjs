// Samlar alla engelska texter ur par ['English', 'Svenska'] i js/**/*.js -> tools/i18n-keys.json
// Hittar också ternära par: [c ? 'A' : 'B', c ? 'a' : 'b'] (paras ihop i ordning).
// Kör om när nya texter tillkommit: node tools/i18n-extract.mjs
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const JS = join(ROOT, 'js');
const SKIP_DIRS = new Set(['art', 'i18n']);
const SKIP_FILES = new Set(['stats8.js', 'flerspel8.js', 'font-hollowmere-ref.js', 'i18n.js']);
// interna id:n som liknar par men inte är text
const ID_WORDS = new Set(['grass', 'mud', 'sand', 'rock', 'water', 'fern', 'fruit', 'meat', 'fish', 'bugs', 'bush', 'path', 'wood', 'steel', 'stone', 'lab', 'trough']);

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { if (!SKIP_DIRS.has(f)) walk(p, out); }
    else if (f.endsWith('.js') && !SKIP_FILES.has(f)) out.push(p);
  }
  return out;
}

const ESC = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' };
function unescape(s) {
  return s.replace(/\\(?:u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|(\r?\n)|(.))/gs, (m, u1, u2, x, nl, c) => {
    if (u1) return String.fromCodePoint(parseInt(u1, 16));
    if (u2) return String.fromCharCode(parseInt(u2, 16));
    if (x) return String.fromCharCode(parseInt(x, 16));
    if (nl) return '';
    return ESC[c] ?? c;
  });
}

// tokenizer: strängar, mallsträngar, skiljetecken. Hoppar över kommentarer.
function tokenize(src) {
  const toks = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2); i = i < 0 ? n : i + 2; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      toks.push({ t: 's', v: unescape(src.slice(i + 1, j)) });
      i = j + 1; continue;
    }
    if (c === '`') {
      let j = i + 1, d = 0;
      while (j < n) {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '$' && src[j + 1] === '{') { d++; j += 2; continue; }
        if (d > 0 && src[j] === '}') { d--; j++; continue; }
        if (d === 0 && src[j] === '`') break;
        j++;
      }
      toks.push({ t: 'tpl', v: src.slice(i + 1, j) });
      i = j + 1; continue;
    }
    if (/\s/.test(c)) { i++; continue; }
    if ('[](){},?:'.includes(c)) { toks.push({ t: 'p', v: c }); i++; continue; }
    // allt annat: ett "o"-token (ordet/tecknet); regex-literaler kan förvirra men är sällsynta här
    toks.push({ t: 'o', v: c }); i++;
  }
  return toks;
}

function matchEnd(toks, i) { // toks[i] är '[' -> index för matchande ']'
  let d = 0;
  for (let j = i; j < toks.length; j++) {
    const t = toks[j];
    if (t.t !== 'p') continue;
    if ('[({'.includes(t.v)) d++;
    else if ('])}'.includes(t.v)) { d--; if (d === 0) return j; }
  }
  return -1;
}

// delar tokens i i+1..j-1 vid kommatecken på djup 0
function splitTop(toks, i, j) {
  const parts = [[]];
  let d = 0;
  for (let k = i + 1; k < j; k++) {
    const t = toks[k];
    if (t.t === 'p') {
      if ('[({'.includes(t.v)) d++;
      else if ('])}'.includes(t.v)) d--;
      else if (t.v === ',' && d === 0) { parts.push([]); continue; }
    }
    parts[parts.length - 1].push({ ...t, d });
  }
  if (parts.length && parts[parts.length - 1].length === 0) parts.pop();
  return parts;
}

function partInfo(part) {
  const top = part.filter((t) => t.d === 0);
  const strs = top.filter((t) => t.t === 's').map((t) => t.v);
  const tpl = top.some((t) => t.t === 'tpl');
  const q = top.some((t) => t.t === 'p' && t.v === '?');
  return { strs, tpl, q, plain: part.length === 1 && part[0].t === 's' };
}

function plausible(en, sv) {
  if (!/[A-Za-z]/.test(en)) return false;
  if (/^#[0-9a-f]{3,8}$/i.test(en)) return false;
  if (/^(https?:|\/|\.\/)/.test(en)) return false;
  if (ID_WORDS.has(sv) || /^[a-z0-9]+_[a-z0-9_]+$/.test(sv) || /^[a-z0-9]+_[a-z0-9_]+$/.test(en)) return false;
  if (en === sv && /^[a-z0-9_]+$/.test(en)) return false; // id-par som ['trike','trike']
  return true;
}

const keys = new Set();
const tplWarn = [];
for (const file of walk(JS)) {
  const src = readFileSync(file, 'utf8');
  const toks = tokenize(src);
  for (let i = 0; i < toks.length; i++) {
    if (toks[i].t !== 'p' || toks[i].v !== '[') continue;
    const j = matchEnd(toks, i);
    if (j < 0) continue;
    const parts = splitTop(toks, i, j);
    if (parts.length !== 2) continue;
    const a = partInfo(parts[0]), b = partInfo(parts[1]);
    if (a.tpl || b.tpl) {
      if ((a.tpl && b.tpl) || a.strs.length || b.strs.length) tplWarn.push(`${relative(ROOT, file)}: ${(parts[0].find((t) => t.t === 'tpl' || t.t === 's') || {}).v}`.slice(0, 150));
      if (a.tpl && b.tpl && !a.strs.length && !b.strs.length) { /* ren mallsträng: ej nycklar */ }
      continue;
    }
    if (!a.strs.length || a.strs.length !== b.strs.length) continue;
    if (!(a.plain && b.plain) && !(a.q && b.q)) continue;
    for (let k = 0; k < a.strs.length; k++) if (plausible(a.strs[k], b.strs[k])) keys.add(a.strs[k]);
  }
}
const sorted = [...keys].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
writeFileSync(join(ROOT, 'tools', 'i18n-keys.json'), JSON.stringify(sorted, null, 1) + '\n');
console.log(`${sorted.length} nycklar -> tools/i18n-keys.json`);
if (tplWarn.length) console.log(`OBS: ${tplWarn.length} par med mallsträng (\`...\${}\`) kan inte översättas via nyckel:\n  ` + tplWarn.join('\n  '));
