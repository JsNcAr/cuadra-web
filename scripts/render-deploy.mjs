/**
 * Fill deploy/Caddyfile.in from the environment and print it.
 * CUADRA_WEB_SITE is the address to serve, CUADRA_WEB_DIR the built files.
 */
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`../deploy/${name}`, import.meta.url), 'utf8');
const values = { CSP: read('csp.txt').trim() };
for (const name of ['CUADRA_WEB_SITE', 'CUADRA_WEB_DIR']) {
  values[name] = process.env[name];
  if (!values[name]) throw new Error(`${name} is not set`);
}
process.stdout.write(
  read('Caddyfile.in').replace(/\$\{(\w+)\}/g, (all, key) => values[key] ?? all),
);
