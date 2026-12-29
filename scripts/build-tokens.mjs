/** design-tokens.json -> CSS custom properties, so colours and sizes live in one place. */
import { readFileSync, writeFileSync } from 'node:fs';

const tokens = JSON.parse(readFileSync(new URL('../design-tokens.json', import.meta.url), 'utf8'));
const lines = Object.entries(tokens).flatMap(([group, values]) =>
  Object.entries(values).map(([name, value]) => `  --${group}-${name}: ${value};`),
);
writeFileSync(
  new URL('../src/styles/tokens.css', import.meta.url),
  `/* Built from design-tokens.json by scripts/build-tokens.mjs. Do not edit. */\n:root {\n${lines.join('\n')}\n}\n`,
);
