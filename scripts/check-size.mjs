/** Fail when the first load is over its budget (docs/ARCHITECTURE.md). */
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const KB = 1024;
const BUDGET = { all: 600, withoutMap: 200 };
const dist = new URL('../dist/', import.meta.url);
const html = readFileSync(new URL('index.html', dist), 'utf8');
// What the page itself asks for; anything loaded later is not part of the first load.
const files = [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
if (!files.length) throw new Error('no scripts found in dist/index.html');

const size = (file) => gzipSync(readFileSync(new URL(file, dist)), { level: 9 }).length / KB;
const total = (list) => list.reduce((sum, file) => sum + size(file), 0);
const all = total(files);
const own = total(files.filter((file) => !/maplibre/i.test(file)));
console.log(
  `first load: ${all.toFixed(0)} KB of ${BUDGET.all}, ${own.toFixed(0)} KB without the map library of ${BUDGET.withoutMap}`,
);
if (all > BUDGET.all || own > BUDGET.withoutMap) process.exit(1);
