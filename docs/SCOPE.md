# Scope: website

Status: draft, 2026-12-29, for review.

## Problem

Someone looking for a home in Bogotá has to search several portals, sees the
same home more than once, and cannot easily tell whether a price is high for its
area.

## Purpose

Help people find a property, mainly to rent, and follow its link to the portal
that advertises it, where they contact the seller or landlord. Show what similar
homes cost along the way.

## Audience

1. **Home seekers**, renting first and buying second.
2. **Portfolio visitors**, who judge the engineering behind it.

## Questions the site answers

- What can I afford, and where?
- Is this price usual for the barrio and stratum?
- How do barrios compare?
- Which adverts match what I need, and where do I contact them?

## In the first version

- Rent and sale, with a clear switch that opens on rent.
- A listing search: monthly cost including admin fee, area, rooms, stratum,
  barrio and distance to TransMilenio. Filters stay in the page address, so a
  search can be bookmarked or shared.
- A listing page with its details, price history and a link to each advert of
  the same home.
- A price map by barrio and localidad, and a page for each barrio.
- A short "how it works" page that links to the code.
- Methodology, data licence, downloads and removal requests.
- Spanish by default, with English.
- Designed for desktop first, and usable on a phone.

## Not in the first version

Accounts, saved searches, favourites and alerts; photos or contact details;
publishing adverts; visitor statistics; valuing a home someone describes; other
cities; houses and commercial property.

## Later

More frequent data updates; more portals; comparing several zones side by side;
rental yield and trends.

## What limits the first version

| Limit | Effect on the site |
|---|---|
| Data is released monthly | Some adverts will be gone; every page shows the data's date |
| Photos and contacts are never published | Details and a link to the portal instead |
| Figures need 30 properties | Many barrios are blank on the map; the page says why |
| History began 2026-12-27 | Trends stay empty for some months |
| Matching and flags are only partly checked | Figures and grouped adverts can be wrong, and the site says so |
| The API allows 60 requests a minute | Pages that need no search read release files |

## Done means (proposed)

- Someone can go from "I want to rent for this budget" to a portal advert.
- Every `Must` requirement in `REQUIREMENTS.md` passes its check.
- It passes WCAG 2.2 AA checks.
- It works on this machine first; deployment is planned after that.

## Constraints

- One developer, no target date.
- Hosted on the maintainer's home server, at first as `cuadra.ramsus.site`,
  under `/opt/cuadra` and run by `app-runner`.
- Built and tried on a development machine before any server work.

## Decided later

Visual design; framework, map library and tiles; the removal contact address.

## Related

The data and API are in
[cuadra-api](https://github.com/JsNcAr/cuadra-api): its `openapi.json` is the
contract.
