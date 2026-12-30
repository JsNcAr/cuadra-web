# cuadra-web

The website of [Cuadra](https://github.com/JsNcAr/cuadra-api): rent and sale
prices of homes in Bogotá, on a map. Under construction: see the
[roadmap](docs/ROADMAP.md).

## Work on it

Node 24 (`nvm use`).

The map needs two things that are not in git:

- **A release** from `cuadra-api`, in `../cuadra-api/data/releases` (or
  `CUADRA_FILES_DIR`), with the `latest.json` that the API's import writes.
- **The base map**: `scripts/basemap.sh YYYYMMDD` cuts Bogotá out of a
  [Protomaps build](https://maps.protomaps.com/builds/) into `data/basemap/`
  (or `CUADRA_BASEMAP_DIR`). It needs Docker.

```sh
npm ci
npm run dev        # http://localhost:5310
npm run verify     # types, lint, format, tests, build and size
npm run e2e        # browser tests on the last build
npm run serve      # build, then serve with Caddy (needs Docker) on :4310
```

The home panel's details come from the API. In development and preview, `/api`
goes to `http://127.0.0.1:8000` (`CUADRA_API_PROXY`); start it in `cuadra-api`:

```sh
uv run --env-file .env python -m cuadra.api import data/releases
uv run --env-file .env uvicorn --factory cuadra.api.main:create_app
```

`npm run serve` does not pass `/api` on yet, so details do not load there; the
portal links still do.

## Settings

To publish an address for removal requests, copy `.env.example` to `.env` and
set `CUADRA_CONTACT`; the build writes it into `config.json`. For shared links
to show the preview image, set `CUADRA_SITE_URL` to the site's public address
before building.

`config.json`, beside the built files, holds where the API, the release files
and the base map are. Change it on the server; no rebuild is needed. The page
asks for `/files/latest.json` early (`index.html`); with `filesUrl` elsewhere,
that request is only wasted.

## Documents

[Scope](docs/SCOPE.md), [requirements](docs/REQUIREMENTS.md),
[design](docs/UX.md), [architecture](docs/ARCHITECTURE.md) and
[decisions](docs/adr/).

## Licence

Code: [MIT](LICENSE).
