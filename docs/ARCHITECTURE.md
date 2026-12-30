# Architecture: website

Status: accepted, 2026-12-29. Implements [REQUIREMENTS.md](REQUIREMENTS.md)
and [UX.md](UX.md). Decisions and their reasons are in [adr/](adr/).

## Shape

A static single-page app. There is no server code in this repository: Caddy
serves the built files, the release files and the base map, and passes `/api` to
the API.

```mermaid
flowchart LR
    subgraph server[One host, served by Caddy]
        app["/ built app"]
        files["/files release files"]
        base["/basemap PMTiles"]
        api["/api cuadra-api"]
    end
    subgraph browser[Browser]
        react[React app]
        worker[Web worker:<br/>filters and figures]
        map[MapLibre GL:<br/>draws the map]
    end
    app --> react
    files --> worker
    base --> map
    api -- "one home: details, history" --> react
    worker -- "figures, homes in view" --> react
    react --> map
```

Everything is on one site, so there is no CORS and the security policy can allow
only its own origin. The API is needed only for the details of one home, a
pasted link and the list of downloads; the map, filters and table work from the
release files alone.

## A visit, step by step

1. The app reads `config.json` (where the data is) and `latest.json` (which
   release is current).
2. It fetches the zone outlines and, in a worker, the map file for rent or sale.
3. The worker returns counts and medians per zone; the page colours and labels
   them.
4. A filter change asks the worker again. Nothing is downloaded.
5. Opening a home reads its portal links from the release, then its details and
   the barrio's usual prices from the API.

## Stack

| Need | Choice |
|---|---|
| Language | TypeScript 6, strict |
| App and build | React 19, Vite 8 |
| Routes | React Router 8 |
| Requests | TanStack Query |
| Map | MapLibre GL JS 6, `pmtiles`, `@protomaps/basemaps` |
| Styling | Plain CSS from design tokens |
| Tests | Vitest, Testing Library, Playwright |
| Quality | ESLint, Prettier, the type checker, in CI |

TypeScript stays below 6.1 until `typescript-eslint` supports 7.

A new runtime dependency needs a decision record.

## Layout

```
src/
  app/       layout, menu, routes, settings, page titles
  map/       MapLibre setup, base style, layers, labels, cards
  data/      release files, API client, worker and its rules
  features/  map, filters, list, detail, table, information pages
  i18n/      es and en dictionaries, number formats
  styles/    global CSS; tokens are built from design-tokens.json
scripts/     tokens, base map, label centres, link previews, deployment, size
deploy/      Caddy templates and their settings example
public/      settings file, fonts for map labels, preview image
e2e/         browser tests and their invented release
```

Only `map/` imports MapLibre, and only `data/` knows the shape of release files
and API responses.

## Data

| What | From | When | Size, compressed |
|---|---|---|---|
| Current release name | `/files/latest.json` (API FR-53) | On open | under 1 KB |
| Zone outlines | release GeoJSON (API FR-28) | On open | about 190 KB for barrios |
| Map file, rent or sale | release ([format](https://github.com/JsNcAr/cuadra-api/blob/main/docs/MAP_FILE.md)) | On open | 217 KB rent, 632 KB sale |
| Identifiers and links | release (API FR-52), in files of 5,000 rows | When a home is opened | about 160 KB each |
| Home details, history, market | API | When opened | |

Release files never change under their name, so they are cached for good.
`latest.json` is always revalidated.

**Worker** (`data/worker.ts`, rules in `data/query.ts`). One per map file, kept
while the page is open. It answers each filter change with the counts and medians
per zone, the histogram and the match count, and each move with the homes in
view. On the real rent data a filter change shows in under 0.4 s. The page only
draws.

**State.** The address holds filters, order, map position, language and the open
zone or home. React state holds the rest. There is no state library.

**API types** are the fields the site reads, written by hand in `data/api.ts`
from the API's `openapi.json`: the generator does not yet work with
TypeScript 6.

**A home** comes from two places. Its portal links and other adverts come from
the release (map and link files), so they work with the API stopped; the address,
history, distances, warnings and the barrio's figures come from the API. The
address holds the advert's identifier and its row, which is checked against the
link files and found again if a new release moved it.

## The map

- The base map is one PMTiles file for Bogotá, extracted from the Protomaps daily
  build. It is 19 MB on the server; a first view fetched about 135 KB of it and
  80 KB of label fonts.
- **Area colours are drawn under the streets**, so streets stay readable and the
  colours keep their strength.
- Zones, outlines and homes are MapLibre layers. Home groups use its clustering.
- Localidad labels, cards and arrows are HTML and SVG over the map, updated on
  every movement.
- Without WebGL the site shows the list and the table, and says why.

## Settings and security

- `config.json`, read on open, holds the API, files and base map addresses
  (NWR-11). The default is the same site, so one build runs anywhere.
- `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:
  blob:; worker-src 'self'; connect-src 'self'; object-src 'none'; base-uri
  'none'`. MapLibre ran under it in Chrome and Firefox.
- No cookies, statistics or third-party requests.

## Performance

Budgets, checked in CI where possible:

| What | Budget |
|---|---|
| JavaScript and CSS on first load, compressed | 600 KB |
| Of that, not MapLibre | 200 KB |
| Map file | 1.5 MB |
| Frame rate while moving | 30 a second or more (NWR-16) |

The bar and panels show first; the map and data load after.

### Measured before deciding

A throwaway test on 2026-12-29: 1,000 real barrios, 19 localidades and 40,000
invented homes, on the maintainer's laptop with Intel graphics, served locally.

| In a real browser window | Chrome 1280 | Chrome 1920 | Firefox 1280 | Firefox 1920 |
|---|---|---|---|---|
| Frames a second while moving | 60 | 58 to 60 | 58 to 60 | 56 to 60 |
| 95% of frames within | 17 ms | 17 ms | 17 ms | 17 to 33 ms |
| Map and data ready | 1.3 s | 0.9 s | 1.1 s | 1.0 s |
| Filter change to redrawn | 180 to 290 ms | 170 to 280 ms | 270 to 320 ms | 250 to 310 ms |

- After a drag the map was complete within 25 ms. After a wheel zoom it took 230
  to 270 ms from the last wheel step, which includes the zoom animation.
- MapLibre is about 420 KB of JavaScript, compressed.
- The test had no React, label rules or real cards, so the real site will be
  somewhat heavier.
- **Measure in a real window.** Headless Firefox reported 34 to 41 frames a
  second at 1920 for the same page.
- A base map with fewer layers was no faster, so the full one stays.
- Labels in HTML over the map cost frames in the headless run, so their updates
  during movement should stay light.

## Delivery

- CI: type check, lint, unit tests, build, size budget, end-to-end tests.
- Build output carries precompressed `.br` and `.zst` files, as in Bastardpedia.
- The build writes an HTML file for each fixed page and language, with its
  title, description and preview tags, so shared links show them without running
  scripts (NWR-12). The texts are in `src/app/pageText.ts`. The preview image,
  `public/preview.jpg`, is a picture of the map without prices, so it does not go
  out of date. An advert's page shows the site's own title.
- The base map is refreshed by running its script; it is not kept in git.

## Labels and cards

They are not MapLibre symbols, because of their rules (what stays first, names in
several lines, cards beside the city).

- `map/labels/layout.ts` places them from the camera, in screen pixels, without
  the map library, so the rules are tested on the real outlines of the city.
- The middle of each localidad is worked out once, from its outline and barrios,
  into `map/labels/centres.ts`. After a change of boundaries, run
  `scripts/label-centres.mjs`.
- Each area has a coarse mask, made when first needed, so "is this point on the
  area" costs one lookup.
- `map/labels/Overlay.ts` draws them as page elements in a layer over the canvas,
  and slides that layer while the map is panned.

## Open points

| Point | When |
|---|---|
| Load on a slow phone ([CHECKS.md](CHECKS.md#known-gaps)) | After launch |
| Smoothness in Firefox on large screens | After launch |
| Real phone, real Safari, screen reader | Before launch |
