/**
 * Fill deploy/Caddyfile.in from the environment and print it.
 * CUADRA_WEB_SITE is the address to serve, CUADRA_WEB_DIR the built files and
 * CUADRA_BASEMAP_DIR the base map. CUADRA_FILES_DIR, when set, serves release
 * files too; on a server they usually come from the API's own configuration.
 */
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`../deploy/${name}`, import.meta.url), 'utf8');
const values = { CSP: read('csp.txt').trim() };
for (const name of ['CUADRA_WEB_SITE', 'CUADRA_WEB_DIR', 'CUADRA_BASEMAP_DIR']) {
  values[name] = process.env[name];
  if (!values[name]) throw new Error(`${name} is not set`);
}
const files = process.env.CUADRA_FILES_DIR;
values.FILES = files
  ? `\n\thandle_path /files/* {\n\t\troot * ${files}\n\t\theader Cache-Control "no-cache"\n\t\tfile_server {\n\t\t\tprecompressed gzip\n\t\t}\n\t}\n`
  : '';
process.stdout.write(
  read('Caddyfile.in').replace(/\$\{(\w+)\}/g, (all, key) => values[key] ?? all),
);
