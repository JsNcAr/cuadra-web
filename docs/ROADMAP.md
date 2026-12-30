# Roadmap: website

Status: accepted, 2026-12-29. **B and W0 to W5 are done**; W6 (launch) has its
checks done ([CHECKS.md](CHECKS.md)) and awaits deployment. Requirements are in
[REQUIREMENTS.md](REQUIREMENTS.md), the design in [UX.md](UX.md) and
[ARCHITECTURE.md](ARCHITECTURE.md).

## Ordering rule

The riskiest work comes first: real data on the map, then the labels and cards,
which the architecture test did not try.

There are no dates. Each milestone ends when its exit check passes.

```mermaid
flowchart LR
    B[B Data files] --> W1
    W0[W0 Skeleton] --> W1[W1 Map] --> W2[W2 Labels] --> W3[W3 Filters] --> W4[W4 Homes] --> W5[W5 Pages] --> W6[W6 Launch]
```

## v0.1

### B. Data files (in cuadra-api)

- Map files for rent and sale (FR-51), advert links (FR-52) and the current
  release name (FR-53).
- A new release with the minimum of 10 properties (FR-26).
- The map file's format written down, for both projects.

**Exit:** a release holds the files, tested, and each map file is at most 1.5 MB
compressed (NWR-15). Can be built beside W0.

### W0. Skeleton

- React, Vite and TypeScript project with the layout in the architecture.
- Design tokens, the two dictionaries and number formats (NWR-01, NWR-02).
- Settings file (NWR-11), security policy (NWR-08), no third parties (NWR-07).
- CI: types, lint, tests, build and size budget (NWR-13).

**Exit:** an empty page in both languages builds, passes CI and is served by the
local Caddy under the security policy.

### W1. Map

- Base map extract, fonts and street style, with colours under the streets
  (WR-55).
- Localidades and barrios from a release, coloured by price, with the legend,
  rent or sale and price per m2 (WR-01, WR-30, WR-31, WR-50, WR-54, WR-58).
- The data's date (WR-44) and loading and failure messages (NWR-14).
- Colours checked again over the street base map.

**Exit:** figures match the release, the colour check passes and the map meets
NWR-16 in Chrome and Firefox.

### W2. Labels and cards

- Counts, names and prices on areas; cards and arrows; grey barrio names; full
  screen (WR-52, WR-57, WR-59 to WR-62).
- A phone layout prototype, agreed before W3 builds the panels.

**Exit:** no label covers another and no card covers the city at 1280, 1440,
1920 and 2560 px, checked by test while moving and zooming; NWR-16 still passes.

### W3. Filters and list

- The worker, all filters, the budget colouring, the match count and the list
  (WR-02 to WR-13, WR-51, WR-56).

**Exit:** one test per filter, a copied address opens the same view, and a
filter change keeps the position.

Left for W4: opening a home from the list, and pasting a portal link (WR-14).

### W4. Homes

- Price labels and groups close up (WR-53).
- The home panel and page, portal links and warnings (WR-20 to WR-25).
- Finding a home by its portal link (WR-14; needs API FR-47).

**Exit:** user stories US-01 to US-04 pass end to end, and links still open with
the API stopped.

### W5. Pages

- The table (WR-32).
- How it works, methodology, data and removal (WR-40 to WR-43).
- Page titles and descriptions for shared links (NWR-12).

**Exit:** every page in the UX design, but the barrio page, exists in both
languages.

### W6. Launch

- Accessibility pass, phone layout and browsers (NWR-03 to NWR-05).
- Every error and empty state, and working without the API (NWR-09, NWR-10).
- Speed on the main pages (NWR-06).
- Website and API deployed on the home server.

**Exit:** every `Must` requirement passes and the site is public.

## Needed from cuadra-api, by milestone

| Needed by | What |
|---|---|
| W1 | Milestone B and a running local API |
| W4 | FR-47; listing, history and market endpoints |
| W6 | The API deployed, and its Caddy template serving the website |

## To test later

### Fewer small counts on the barrio map (spacing rule)

**Why:** most barrios with rent data have under 10 homes (434 of 661 in release
`bogota-2026-12-r2`), and their counts crowd the map and cost drawing time.

**Rule to try:** a barrio with fewer than 10 homes shows its count only where it
has clear space around it, at every zoom level. No zoom cut-off, so nothing
appears all at once. Barrios with a price are not affected, and the hidden homes
still count in the localidad totals (WR-52: reachable by zooming).

**Measured so far**, labels on a 1920 px screen with 28 px of clear space:

| Zoom, times the city view | 3 | 4 | 5 | 7 |
|---|---|---|---|---|
| Without the rule | 324 | 270 | 233 | 155 |
| With it | 183 | 169 | 162 | 127 |

**Steps**

1. Add the clearance to the barrio placement in `src/map/labels/layout.ts`,
   behind a setting, so both can be compared.
2. Try 16 and 28 px at 1280 and 1920 px.
3. Measure frames per second while dragging at the barrio level, in Chrome and
   Firefox, with and without it (not measured yet).
4. Check that the label tests pass and decide by looking at both.

**Keep it if** the map reads better and no barrio with a price is lost.

## What can slip

WR-06, WR-07, WR-08, WR-14, WR-24, WR-25, WR-43, WR-57, NWR-06, NWR-09,
NWR-12 and NWR-15 are `Should`. If one slips, it moves to v0.2.

## After v0.1

| Version | Contents |
|---|---|
| v0.2 | Barrio pages with figures by stratum and trends (WR-33, WR-34), similar homes (WR-26), anything that slipped |
| Later | Saved searches and alerts, more data layers, more frequent releases |

## Risks to retire early

| Risk | Retired in |
|---|---|
| The map file is larger than planned | B |
| Labels and cards on MapLibre are slow or collide | W2 |
| The phone layout does not work | W2 |
| Portal links stop matching adverts between releases | W4 |
