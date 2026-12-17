import fs from 'node:fs';
const keys = JSON.parse(fs.readFileSync('tools/i18n-keys.json', 'utf8'));
const k = Array.isArray(keys) ? keys : Object.keys(keys);
const de = (await import('file:///' + process.cwd().replace(/\\/g, '/') + '/js/i18n/de.js?' + Date.now())).default;
console.log(JSON.stringify(k.filter((x) => !(x in de)), null, 1));
console.log('extra', JSON.stringify(Object.keys(de).filter((x) => !k.includes(x))));
