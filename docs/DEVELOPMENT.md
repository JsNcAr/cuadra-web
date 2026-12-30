# Development

## Requirements

| Tool | For |
|---|---|
| Node 24 (`nvm use`) | everything |
| A release from cuadra-api | real data while developing |
| Docker | the base map and `npm run serve` |

The browser tests bring their own invented release (`e2e/fixtures`), so they run
without any of the data.

## Data on your machine

| What | Where | Override |
|---|---|---|
| Release files, with the `latest.json` the API's import writes | `../cuadra-api/data/releases` | `CUADRA_FILES_DIR` |
| Base map, from `scripts/basemap.sh YYYYMMDD` | `data/basemap/` | `CUADRA_BASEMAP_DIR` |
| API, for home details and downloads | `http://127.0.0.1:8000` | `CUADRA_API_PROXY` |

Start the API from `cuadra-api`:

```sh
uv run --env-file .env python -m cuadra.api import data/releases
uv run --env-file .env uvicorn --factory cuadra.api.main:create_app
```

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Development server on http://localhost:5310 |
| `npm run verify` | Types, lint, format, unit tests, build, size budget |
| `npm run e2e` | Browser tests on the last build |
| `npm run serve` | Build and serve with Caddy, as on a server, on port 4310 |
| `npm run format` | Format all files |

Run `npm run build` before `npm run e2e`.

## Tests

- **Unit** (Vitest): filtering and figures, label placement on the real outlines
  of the city, settings and components.
- **Browser** (Playwright): every user flow, the error states and axe
  accessibility checks, in Chromium, Firefox and WebKit.

```sh
npx playwright install chromium firefox webkit
npx playwright test --project=chromium
```

Where the system lacks WebKit's libraries, use Playwright's image, with the
version from `package.json`:

```sh
docker run --rm --init --ipc=host -v "$PWD:/work" -w /work \
  mcr.microsoft.com/playwright:v1.66.1-noble npx playwright test --project=webkit
```

CI runs Firefox in a window on a virtual screen (`xvfb-run`), because headless
Firefox cannot draw the map without a graphics card.

## Settings

| Setting | Where | Effect |
|---|---|---|
| `CUADRA_CONTACT` | `.env` | Address for removal requests, written into `config.json` |
| `CUADRA_SITE_URL` | `.env` | Public address, for link preview images |
| `apiUrl`, `filesUrl`, `basemapUrl` | `config.json` beside the build | Where the data is; change on the server without rebuilding |

The page asks for `/files/latest.json` early (`index.html`); with `filesUrl`
elsewhere, that request is only wasted.

## Conventions

- Only `src/map/` imports MapLibre; only `src/data/` knows the shape of release
  files and API responses.
- State that should survive a copied link lives in the address.
- Every visible string is in `src/i18n/es.ts` and `en.ts`; titles and
  descriptions of pages are in `src/app/pageText.ts`.
- Colours, spaces and sizes come from `design-tokens.json`.
- No inline styles: the content security policy forbids them.
- A new runtime dependency needs a [decision record](adr/).
- The first load is budgeted at 600 KB compressed (`npm run size`).

## Common changes

| To | Do |
|---|---|
| Add a page | Component in `src/features/`, route in `app/routes.tsx`, link in `app/Menu.tsx`, title in `app/pageText.ts` |
| Add a filter | `data/filters.ts`, `data/query.ts` with a test, `features/filters/`, both dictionaries |
| Follow a change of boundaries | Run `scripts/label-centres.mjs` |
| Refresh the base map | Run `scripts/basemap.sh` with a new date |
