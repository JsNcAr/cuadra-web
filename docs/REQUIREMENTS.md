# Requirements: website

Status: accepted, 2026-12-29. Based on [SCOPE.md](SCOPE.md).

Priority: `Must` is needed for the first version, `Should` is wanted but can
slip, `Could` is later. Identifiers are never reused. "API" names the
requirement in
[cuadra-api](https://github.com/JsNcAr/cuadra-api/blob/main/docs/REQUIREMENTS.md)
that a row waits for, when it is not built yet.

## User stories

| ID | As | I want to | So that |
|---|---|---|---|
| US-01 | a renter | see homes within my monthly budget, admin fee included | I only look at what I can pay |
| US-02 | a renter or buyer | narrow by barrio, size, rooms and transport | the list fits how I live |
| US-03 | a renter or buyer | open the portal's advert from a result | I can contact who is offering it |
| US-04 | a renter or buyer | know whether a price is usual for the area | I can judge or negotiate |
| US-05 | a newcomer to the city | see prices on a map | I learn where I could live |
| US-06 | a portfolio visitor | understand how the data is made | I can judge the work |

## Searching (US-01, US-02)

| ID | Requirement | Priority | Check | API |
|---|---|---|---|---|
| WR-01 | Switch between rent and sale; rent is the default | Must | A first visit shows rentals | |
| WR-02 | Filter rentals by monthly cost, rent plus admin fee, and say when an advert states no fee | Must | No result exceeds the budget | FR-39 |
| WR-03 | Filter sales by price | Must | No result is outside the range | |
| WR-04 | Filter by barrio or localidad, found by typing its name | Must | Typing part of a name offers it | FR-50 |
| WR-05 | Filter by area, minimum bedrooms, bathrooms, parking and stratum | Must | One test per filter | FR-40 |
| WR-06 | Choose several barrios at once | Should | Results are the union | FR-41 |
| WR-07 | Filter by distance to TransMilenio | Should | Known points give known results | FR-42 |
| WR-08 | Filter by amenities, pets allowed among them | Should | Results have all chosen amenities | FR-43 |
| WR-09 | Order by newest, price, price per m2 or area | Must | Each order holds across pages | FR-44 |
| WR-10 | Show how many results match | Should | The number equals the results | FR-45 |
| WR-11 | Show each home once, with its other adverts inside | Must | Two adverts of one home give one result | FR-46 |
| WR-12 | Keep filters, order and language in the page address | Must | A copied address opens the same view | |
| WR-13 | Show only adverts seen in the latest data unless asked otherwise | Must | Inactive adverts are absent by default | |
| WR-14 | Find a listing by pasting its portal link | Should | A pasted link opens its page | FR-47 |

## A listing (US-03, US-04)

| ID | Requirement | Priority | Check | API |
|---|---|---|---|---|
| WR-20 | Show price, admin fee, area, rooms, parking, stratum, barrio, address when known, amenities and distances; unknown values say so | Must | No empty value is shown as zero | |
| WR-21 | Link to the portal's advert, one link per advert of the home, naming the portal | Must | Each link opens that advert | FR-46 |
| WR-22 | Compare its price per m2 with the barrio's usual range for the same stratum, or say there is not enough data | Must | Figures equal the market endpoint's | |
| WR-23 | Warn about conflicting data and unusual prices in plain words | Must | A listing with a conflict or flag shows it | |
| WR-24 | Show price changes over time | Should | Each recorded price appears once | |
| WR-25 | Show its location on a map, saying when it is approximate | Should | The marker matches the coordinates | |
| WR-26 | Show similar listings | Could | Same operation, barrio and stratum | FR-48 |

## Prices by area (US-04, US-05)

| ID | Requirement | Priority | Check |
|---|---|---|---|
| WR-30 | Map median price per m2 by localidad and barrio, for rent and sale | Must | Colours and figures equal the release |
| WR-31 | Show areas without enough data as such, never as cheap | Must | A blank area has its own style and legend entry |
| WR-32 | Give the map's figures as a sortable table too | Must | Every figure on the map is in the table |
| WR-33 | A page per barrio: figures by stratum, sample sizes and a link to its listings | Must | Figures equal the market endpoint's |
| WR-34 | Trends over time on the barrio page | Should | One point per release |

## Information pages (US-06)

| ID | Requirement | Priority | Check |
|---|---|---|---|
| WR-40 | "How it works": sources, processing and a link to the code | Must | Reachable from every page |
| WR-41 | Methodology and limits: how figures, grouping and flags work, and that their accuracy is only partly checked | Must | Reachable from every figure |
| WR-42 | Data licence, attributions for boundaries and layers, and how to ask for removal | Must | Reachable from every page |
| WR-43 | Downloads of the release files | Should | Links and checksums match the API |
| WR-44 | Show the data's date on every page that shows data | Must | The date is the release's |

## Non-functional

| ID | Requirement | Priority | Check |
|---|---|---|---|
| NWR-01 | Spanish by default, English available; all interface text in both | Must | No untranslated text in either |
| NWR-02 | Money in COP and numbers written for the chosen language | Must | Unit tests per language |
| NWR-03 | Meet WCAG 2.2 AA, with full keyboard use | Must | Automated checks pass and a manual pass is recorded |
| NWR-04 | Designed for 1280 px and wider first; every task works at 360 px | Must | Each user story done at both widths |
| NWR-05 | The last two versions of Chrome, Firefox, Safari and Edge | Must | Browser tests |
| NWR-06 | Core Web Vitals in the "good" range: LCP 2.5 s, INP 200 ms, CLS 0.1 | Should | Lighthouse on the main pages |
| NWR-07 | No cookies, no visitor statistics, no third-party trackers | Must | The browser shows no such request or cookie |
| NWR-08 | A strict content security policy | Must | No violation on any page |
| NWR-09 | The map and barrio figures work when the API is down | Should | With the API stopped, they load |
| NWR-10 | Loading, empty, error, rate limited and removed listing each have their own message | Must | Each state is tested |
| NWR-11 | Nothing assumes a host: the API address and file address are settings | Must | It runs locally against a local API |
| NWR-12 | Each page has its own title, description and preview image | Should | Shared links show them |
| NWR-13 | Lint, type check and tests pass in CI | Must | Branch protection |

## Not included

Accounts, saved searches, favourites, alerts, photos, contact details,
publishing adverts, visitor statistics and valuations.
