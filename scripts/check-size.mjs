/** Fail when what the map page downloads is over its budget (docs/ARCHITECTURE.md). */
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const KB = 1024;
const BUDGET = { all: 600, withoutMap: 200 };
const assets = new URL('../dist/assets/', import.meta.url);
// The map page is the first page and needs every script and style, loaded at once or not.
const files = readdirSync(assets).filter((file) => /\.(js|mjs|css)$/.test(file));
if (!files.length) throw new Error('no scripts found in dist/assets');

const size = (file) => gzipSync(readFileSync(new URL(file, assets)), { level: 9 }).length / KB;
const total = (list) => list.reduce((sum, file) => sum + size(file), 0);
const all = total(files);
const own = total(files.filter((file) => !/maplibre/i.test(file)));
console.log(
  `first load: ${all.toFixed(0)} KB of ${BUDGET.all}, ${own.toFixed(0)} KB without the map library of ${BUDGET.withoutMap}`,
);
if (all > BUDGET.all || own > BUDGET.withoutMap) process.exit(1);
