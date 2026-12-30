/**
 * Fill deploy/Caddyfile.in from the environment and print it (docs/DEPLOY.md).
 * CUADRA_WEB_SITE is the address to serve, CUADRA_WEB_DIR the built files and
 * CUADRA_BASEMAP_DIR the base map. CUADRA_FILES_DIR serves the release files
 * and CUADRA_API_PORT passes the API on; without them, neither is served.
 */
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`../deploy/${name}`, import.meta.url), 'utf8');
const fill = (text, values) => text.replace(/\$\{([A-Z_]+)\}/g, (all, key) => values[key] ?? all);

const env = process.env;
for (const name of ['CUADRA_WEB_SITE', 'CUADRA_WEB_DIR', 'CUADRA_BASEMAP_DIR']) {
  if (!env[name]) throw new Error(`${name} is not set`);
}
process.stdout.write(
  fill(read('Caddyfile.in'), {
    ...env,
    CSP: read('csp.txt').trim(),
    FILES: env.CUADRA_FILES_DIR ? fill(read('files.caddy.in'), env) : '',
    API: env.CUADRA_API_PORT ? fill(read('api.caddy.in'), env) : '',
  }),
);
