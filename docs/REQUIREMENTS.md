# Requirements: website

Status: accepted, 2026-12-29; revised after the map prototypes.
Based on [SCOPE.md](SCOPE.md).

Priority: `Must` is needed for the first version, `Should` is wanted but can
slip, `Could` is later. Identifiers are never reused. "API" names the
requirement in
[cuadra-api](https://github.com/JsNcAr/cuadra-api/blob/main/docs/REQUIREMENTS.md)
that a row waits for, when it is not built yet. Searching happens in the
browser, over a map file in each release (API FR-51).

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
| WR-02 | Filter rentals by monthly cost, rent plus admin fee, and say when an advert states no fee | Must | No result exceeds the budget | FR-51 |
| WR-03 | Filter sales by price | Must | No result is outside the range | FR-51 |
| WR-04 | Filter by barrio or localidad, found by typing its name | Must | Typing part of a name offers it, and choosing it moves the map there | FR-51 |
| WR-05 | Filter by area, minimum bedrooms, bathrooms, parking and stratum | Must | One test per filter | FR-51 |
| WR-06 | Choose several barrios at once | Should | Results are the union | FR-51 |
| WR-07 | Filter by distance to TransMilenio | Should | Known points give known results | FR-51 |
| WR-08 | Filter by amenities, pets allowed among them | Should | Results have all chosen amenities | FR-51 |
| WR-09 | List the homes in the current map view, ordered by newest, price, price per m2 or area | Must | The list matches the view in each order | FR-51 |
| WR-10 | Show how many homes match | Must | The number equals the results | FR-51 |
| WR-11 | Show each home once, with its other adverts inside | Must | Two adverts of one home give one result | FR-51 |
| WR-12 | Keep filters, order and language in the page address | Must | A copied address opens the same view | |
| WR-13 | Show only adverts seen in the latest data unless asked otherwise | Must | Inactive adverts are absent by default | FR-51 |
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

## The map (US-01, US-02, US-04, US-05)

| ID | Requirement | Priority | Check |
|---|---|---|---|
| WR-50 | The home page is a map filling the window under one slim bar, with filter and detail panels that collapse | Must | At 1280x720 the map has at least 70% of the window with filters open |
| WR-30 | Show localidades, then barrios as the user zooms in, coloured by the median price: the monthly cost or sale price by default, with a switch to price per m2 | Must | Without filters, price per m2 figures equal the release, and totals equal the median of the map file |
| WR-51 | With a budget set, colour areas by how many homes fit it | Must | Colours follow the counts |
| WR-52 | Show on every area how many homes match the filters; clicking it zooms in | Must | Every area in view shows its count or is reachable by zooming, and the numbers add up to WR-10 |
| WR-53 | Close up, show each home as a point labelled with its price, grouping points that overlap | Must | Every matching home is reachable |
| WR-54 | A nine-step colour scale, shown as one bar, from blue through green, yellow and orange to red, with a blue-to-red scale the user can choose instead; each range is written in the legend and the value shown on hover | Must | Neighbouring steps, as blended on the see-through map, pass colour difference checks with and without colour blindness |
| WR-31 | Show areas with fewer than 10 homes as "not enough data" in price colouring, never as cheap, and mark figures from 10 to 29 homes as approximate | Must | A blank area has its own pattern and legend entry; approximate figures carry a ≈ explained in the legend |
| WR-55 | A calm vector base map of Bogotá, with streets, parks and names visible through see-through area colours | Must | Streets and parks can be followed under every colour at every zoom level |
| WR-56 | Change filters without reloading the map or losing the position | Must | The view stays after a filter change, except choosing a place |
| WR-57 | Offer a full screen view that keeps the legend | Should | The map fills the screen and Escape leaves it |
| WR-58 | Three zoom levels: localidades up to about 3 times the city view, barrios up to about 9 times, then homes | Must | Each level appears in its range |
| WR-59 | Label each area with what fits, in this order: count, name, price. Text may shrink and long names be shortened | Must | No label covers another; the count is on its own area |
| WR-60 | A localidad on screen whose name does not fit gets a card with its name and price beside the city, joined to it by an arrow | Must | A card never covers the city or a control, and none is shown for a zone out of view; without room, the name shows on hover |
| WR-61 | Labels, cards and arrows stay on screen and attached to their areas while the map moves | Must | Nothing disappears or detaches during a zoom or drag |
| WR-62 | Once a barrio fills much of the screen, keep its name visible in grey behind the homes | Must | The barrio in view can always be named |
| WR-32 | Give the map's figures as a sortable table too | Must | Every figure on the map is in the table |
| WR-33 | A page per barrio: figures by stratum, sample sizes and a link to see its homes on the map | Should | Figures equal the market endpoint's. Moved to v0.2 |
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
| NWR-04 | Designed for 1280 px and wider first; every task works at 360 px | Must | Each user story done at 360, 1280, 1440, 1920 and 2560 px, with nothing clipped |
| NWR-05 | The last two versions of Chrome, Firefox, Safari and Edge | Must | Browser tests |
| NWR-06 | Core Web Vitals in the "good" range: LCP 2.5 s, INP 200 ms, CLS 0.1 | Should | Lighthouse on the main pages |
| NWR-07 | No cookies, no visitor statistics, no third-party trackers | Must | The browser shows no such request or cookie |
| NWR-08 | A strict content security policy | Must | No violation on any page |
| NWR-09 | The map, filters and barrio figures work when the API is down | Should | With the API stopped, they work |
| NWR-10 | Loading, empty, error, rate limited and removed listing each have their own message | Must | Each state is tested |
| NWR-11 | Nothing assumes a host: the API address and file address are settings | Must | It runs locally against a local API |
| NWR-12 | Each page has its own title, description and preview image | Should | Shared links show them |
| NWR-13 | Lint, type check and tests pass in CI | Must | CI passes on `main` |
| NWR-14 | The base map appears first and every slow part says it is loading, then succeeds or says it failed | Must | With a slow or failing network, nothing loads forever |
| NWR-15 | The map file for one operation is at most 1.5 MB compressed | Should | Size check on each release |
| NWR-16 | The map moves smoothly: at least 30 frames a second while zooming or dragging, and fully redrawn within 200 ms of stopping | Must | Measured in Chrome and Firefox at 1280x720 and 1920x1080 on the maintainer's computer |

## Not included

Accounts, saved searches, favourites, alerts, photos, contact details,
publishing adverts, visitor statistics and valuations.
