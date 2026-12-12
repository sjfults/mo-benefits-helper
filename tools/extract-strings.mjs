#!/usr/bin/env node
// Lists every translatable string in js/app.js as a JSON object (English -> "").
// Usage: node tools/extract-strings.mjs [locales/es.js] > locales/template.json
// With an existing locale file, already-translated strings are kept and
// strings no longer used are dropped.
import {readFileSync} from 'node:fs';
const src = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
const re = /\b[tN]\(\s*(['"])((?:\\.|(?!\1).)*)\1/g;
const found = new Set();
for (const m of src.matchAll(re)) found.add(m[2].replace(/\\(['"\\])/g, '$1'));
let old = {};
if (process.argv[2]) {
  const w = {LOCALES: {}};
  new Function('window', 'LOCALES', readFileSync(process.argv[2], 'utf8'))(w, w.LOCALES);
  old = Object.values(w.LOCALES)[0]?.strings || {};
}
const out = {};
for (const s of [...found].sort()) out[s] = old[s] || '';
console.log(JSON.stringify(out, null, 2));
console.error(`${found.size} strings, ${Object.values(out).filter(Boolean).length} translated`);
