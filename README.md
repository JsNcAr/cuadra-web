<div align="center">

# Cuadra

**What does it cost to live in each part of Bogotá?**
Rent and sale prices of apartments on a map, with a link to every advert.

[![CI](https://github.com/JsNcAr/cuadra-web/actions/workflows/ci.yml/badge.svg)](https://github.com/JsNcAr/cuadra-web/actions/workflows/ci.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)
[![Data: CC BY-NC-SA 4.0](https://img.shields.io/badge/data-CC%20BY--NC--SA%204.0-lightgrey)](https://github.com/JsNcAr/cuadra-api/blob/main/LICENSE-DATA)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Node](https://img.shields.io/badge/node-24-339933)

![The map of Bogotá coloured by typical monthly rent in each localidad](docs/images/map.jpg)

</div>

This is the website. The data collection and public API live in
[cuadra-api](https://github.com/JsNcAr/cuadra-api).

**Status:** feature complete for the first version; not yet deployed. See the
[roadmap](docs/ROADMAP.md).

## What you can do

- **See prices by zone**, from localidades to barrios to single homes, as a total
  or per m², for rent or sale.
- **Set a budget** and the map colours each zone by how many homes fit it.
- **Filter** by area, bedrooms, bathrooms, parking, stratum, TransMilenio
  distance and amenities.
- **Open a home**: its adverts on each portal, how its price compares with the
  barrio's usual range, and anything that looks odd about it.
- **Paste a portal link** to find that advert.
- **Read the figures as a table**, and download the data.

In Spanish and English. No accounts, cookies or trackers.

| Homes within a budget                                                                                 | One home                                                                                               |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| ![Barrios coloured by how many homes fit a budget, with the list beside them](docs/images/budget.jpg) | ![The panel of a home, with its price per square metre compared with the barrio](docs/images/home.jpg) |

| Table                                                                     | On a phone                                                                                                                                                                                 |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ![Typical prices by localidad in a sortable table](docs/images/table.jpg) | <img src="docs/images/phone-map.jpg" alt="The city map on a phone" width="195"> <img src="docs/images/phone-filters.jpg" alt="The filters as a sheet over the map on a phone" width="195"> |

## How it works

A static app: the browser downloads a monthly release, filters it in a web worker
and draws it with [MapLibre](https://maplibre.org/) over a self-hosted base map.
The API is asked only about one home at a time, so the map keeps working without
it. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it

You need Node 24 (`nvm use`), Docker (for the base map), and a release built by
[cuadra-api](https://github.com/JsNcAr/cuadra-api#quick-start).

```sh
npm ci
scripts/basemap.sh YYYYMMDD   # once: a date from maps.protomaps.com/builds
npm run dev                   # http://localhost:5310
```

The release is read from `../cuadra-api/data/releases`. Full setup, tests and
conventions: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). To put it on a server:
[docs/DEPLOY.md](docs/DEPLOY.md).

## Documentation

Start at the [documentation index](docs/README.md).

## Licence and credits

Code: [MIT](LICENSE). Data: CC BY-NC-SA 4.0, from the
[Cuadra API](https://github.com/JsNcAr/cuadra-api). Boundaries: IDECA,
CC BY 4.0. Base map: © OpenStreetMap contributors, via Protomaps. Map fonts:
Noto Sans, SIL OFL 1.1. The idea grew from
[Builker's bogota-apartments](https://github.com/builker-col/bogota-apartments).

Prices are asking prices from adverts and may be wrong or out of date.
