# Scope: website

Status: accepted, 2026-12-29. Updated the same day: the map is the centre.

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

- **A map of Bogotá as the home page**, filling the screen, with filters beside
  it. Rent and sale, with a clear switch that opens on rent.
- Zoomed out, localidades and then barrios are coloured by median price, or by
  how many homes fit once a budget is set. Each shows how many homes match.
  Close up, each home appears with its price.
- Filters: monthly cost including admin fee, area, rooms, stratum, barrio and
  distance to TransMilenio. The map and counts react at once, and filters stay
  in the page address.
- A list of the homes in view, and for each home a panel with its details, price
  history and a link to each advert.
- A page for each barrio.
- A short "how it works" page that links to the code.
- Methodology, data licence, downloads and removal requests.
- Spanish by default, with English.
- Designed for desktop first, and usable on a phone.

Areas are coloured and homes drawn as points. There is no blurred heat map,
which would show where adverts are dense, or prices where there are none.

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
| Figures need 10 properties, and are approximate below 30 | Some barrios are blank or marked ≈ on the map; the page says why |
| History began 2026-12-27 | Trends stay empty for some months |
| Matching and flags are only partly checked | Figures and grouped adverts can be wrong, and the site says so |
| The API allows 60 requests a minute | The map filters a release file in the browser |
| That file is downloaded before filtering | A slower first load, mostly on phones |

## Done means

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
