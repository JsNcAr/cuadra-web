# cuadra-web

The website of [Cuadra](https://github.com/JsNcAr/cuadra-api): rent and sale
prices of homes in Bogotá, on a map. Under construction: see the
[roadmap](docs/ROADMAP.md).

## Work on it

Node 24 (`nvm use`).

```sh
npm ci
npm run dev        # http://localhost:5310
npm run verify     # types, lint, format, tests, build and size
npm run e2e        # browser tests on the last build
npm run serve      # build, then serve with Caddy (needs Docker) on :4310
```

## Settings

`config.json`, beside the built files, holds where the API, the release files
and the base map are. Change it on the server; no rebuild is needed.

## Documents

[Scope](docs/SCOPE.md), [requirements](docs/REQUIREMENTS.md),
[design](docs/UX.md), [architecture](docs/ARCHITECTURE.md) and
[decisions](docs/adr/).

## Licence

Code: [MIT](LICENSE).
