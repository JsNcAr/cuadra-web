import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { brotliCompressSync, gzipSync, zstdCompressSync } from 'node:zlib';
import react from '@vitejs/plugin-react';
import sirv from 'sirv';
import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import type { Connect, Plugin } from 'vite';
import { pageHtml } from './scripts/link-previews.ts';
import { PAGES } from './src/app/pageText.ts';

/** The policy the server sends (deploy/csp.txt), so preview and tests run under it. */
const csp = readFileSync(new URL('./deploy/csp.txt', import.meta.url), 'utf8').trim();

/**
 * In development and preview, serve the release files and the base map from
 * folders on this machine, as the web server does.
 */
function localData(): Plugin {
  const folders = {
    '/files': process.env.CUADRA_FILES_DIR ?? '../cuadra-api/data/releases',
    '/basemap': process.env.CUADRA_BASEMAP_DIR ?? 'data/basemap',
  };
  const mount = (server: { middlewares: Connect.Server }) => {
    for (const [path, folder] of Object.entries(folders)) {
      const serve = sirv(folder, {
        dev: true,
        onNoMatch: (_, response) => {
          response.statusCode = 404;
          response.end();
        },
      });
      server.middlewares.use(path, (request, response) => {
        serve(request, response);
      });
    }
  };
  return { name: 'local-data', configureServer: mount, configurePreviewServer: mount };
}

/**
 * config.json with what this machine's .env adds to it. The built file can still
 * be changed on the server.
 */
function settingsFile(): Plugin {
  let written = '';
  let outDir = 'dist';
  return {
    name: 'settings-file',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
      const settings = JSON.parse(
        readFileSync(join(config.root, 'public/config.json'), 'utf8'),
      ) as object;
      const { CUADRA_CONTACT: contact } = loadEnv(config.mode, config.root, 'CUADRA_');
      written = `${JSON.stringify({ ...settings, ...(contact && { contact }) }, null, 2)}\n`;
    },
    configureServer(server) {
      server.middlewares.use('/config.json', (_, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.end(written);
      });
    },
    writeBundle() {
      writeFileSync(join(outDir, 'config.json'), written);
    },
  };
}

/** An HTML file for each fixed page, in both languages: tabla.html, en/tabla.html. */
function linkPreviews(): Plugin {
  let outDir = 'dist';
  let site: string | undefined;
  return {
    name: 'link-previews',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
      site = loadEnv(config.mode, config.root, 'CUADRA_').CUADRA_SITE_URL;
    },
    writeBundle() {
      const html = readFileSync(join(outDir, 'index.html'), 'utf8');
      for (const [path, texts] of Object.entries(PAGES)) {
        for (const language of ['es', 'en'] as const) {
          const address = language === 'es' ? path : `/en${path === '/' ? '' : path}`;
          const file = join(outDir, `${address === '/' ? '/index' : address}.html`);
          mkdirSync(dirname(file), { recursive: true });
          const url = site ? new URL(address, site) : null;
          writeFileSync(file, pageHtml(html, texts[language], language, url));
        }
      }
    },
  };
}

/** Compressed copies beside each text file, so the server never compresses on request. */
function precompress(): Plugin {
  let outDir = 'dist';
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
  return {
    name: 'precompress',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      for (const path of walk(outDir).filter((p) => /\.(js|mjs|css|html|svg)$/.test(p))) {
        const data = readFileSync(path);
        writeFileSync(`${path}.br`, brotliCompressSync(data));
        writeFileSync(`${path}.zst`, zstdCompressSync(data));
        writeFileSync(`${path}.gz`, gzipSync(data, { level: 9 }));
      }
    },
  };
}

/** The API under the same address as the site, as the web server passes it on. */
const proxy = { '/api': process.env.CUADRA_API_PROXY ?? 'http://127.0.0.1:8000' };

export default defineConfig({
  plugins: [react(), settingsFile(), linkPreviews(), localData(), precompress()],
  build: {
    // The map library is one large file by nature; scripts/check-size.mjs holds the budget.
    chunkSizeWarningLimit: 1100,
    rolldownOptions: {
      output: {
        // A name of its own, so the size check can tell the map library apart.
        codeSplitting: {
          groups: [{ name: 'maplibre', test: /node_modules\/(maplibre-gl|@maplibre|pmtiles)\// }],
        },
      },
    },
  },
  // Ports of its own: another project's offline app on a default port would take over.
  server: { port: 5310, proxy },
  preview: { port: 4310, proxy, headers: { 'Content-Security-Policy': csp } },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
