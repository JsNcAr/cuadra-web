# UX design: website

Status: accepted, 2026-12-29; built for v0.1 except the barrio page. Implements
[REQUIREMENTS.md](REQUIREMENTS.md). Pictures of the built site are in the
[README](../README.md).
Reference prototype: [prototype/](prototype/README.md).

Parts marked **(new)** are proposals that the prototype does not show.

## Principles

1. The map is the site. Controls stay at its edges.
2. A figure never appears without how many homes it rests on.
3. Unknown is not zero, and too little data is not cheap.
4. The portal's advert is the way to contact anyone.

## Pages

| Address | Page | Requirements |
|---|---|---|
| `/` | Map, filters, list and detail panel | WR-01 to WR-13, WR-50 to WR-62 |
| `/barrio/{code}` **(new)**, v0.2 | Figures by stratum, trend, link to the map | WR-33, WR-34 |
| `/aviso/{id}` **(new)** | One home, full page of the detail panel | WR-20 to WR-26 |
| `/tabla` **(new)** | The map's figures as a sortable table | WR-32 |
| `/como-funciona` **(new)** | Sources, processing, link to the code | WR-40 |
| `/metodologia` **(new)** | Figures, grouping, flags and their limits | WR-41 |
| `/datos` **(new)** | Downloads, licence, attributions, removal | WR-42, WR-43 |

Filters, order, map position and the open home or zone are kept in the address.
English pages have the same addresses under `/en` **(new)**.

A "Menú" button in the top bar lists the pages and keeps the filters between
them. The table shows localidades or barrios (`?nivel=barrio`), with both the
typical price and the price per m², under the filters chosen on the map.

## Layout

From 1280 px:

```
+---------------------------------------------------------------+
| Cuadra  [Arriendo|Venta]  [search or paste a link]       [EN] |
+------------+-------------------------------------+------------+
| [Filtros|  | (where)                  (options)  | Detail     |
|  Lista]    |                                     | panel,     |
|            |                 MAP                 | only when  |
| 300 px     |                              (zoom) | something  |
|            | (legend and data date)              | is open    |
+------------+-------------------------------------+------------+
```

- **Where**: the level and the barrio under the centre.
- **Options**: price total or per m², and which colour scale.
- **Zoom**: in, out, whole city, full screen.
- **Legend**: what the colours mean, the colour bar, "menos de 10", what "≈"
  and the dark number mean, the data's date **(new)** and attribution. One row,
  to leave the map its height.
- Both panels collapse **(new)**. Menu links to the information pages sit in the
  bar **(new)**.

Below 800 px (accepted as a basis, 2026-12-29:
[prototype/phone.html](prototype/phone.html)): the map fills the screen, the
bar keeps rent/sale and search, and filters, list and detail share a bottom sheet
with three heights: closed (shows the match count), half and full, moved with
two buttons. While the sheet is open the map keeps only the colour bar. No cards
with arrows: a tap on a zone opens a "Zona" tab with its name, price and count,
and a button to see its homes.

## Main tasks

| Story | Steps |
|---|---|
| US-01 Rent within a budget | Open the site; drag the budget; areas recolour by how many homes fit; click one; open "Lista"; open a home; "Ver anuncio" |
| US-02 Narrow by how I live | Set area, rooms, stratum, TransMilenio, or type a barrio; counts follow |
| US-03 Contact the seller | Home panel; one button per portal |
| US-04 Is this price usual? | Home panel compares price per m² with the barrio and stratum |
| US-05 Learn the city | Read localidad colours; zoom to barrios; open a barrio's page |
| US-06 Judge the work | "Cómo funciona" from the bar; link to the code |

## The map

### Levels

| Level | Zoom, times the city view | Shows | Click |
|---|---|---|---|
| Localidades | below 3 | Colour, count, name, price | Detail panel and zoom in |
| Barrios | 3 to 9 | The same, per barrio | Detail panel and zoom in |
| Homes | 9 and above | Pale colour, grey barrio names, price labels and "N casas" groups, stations | A home opens its panel; a group zooms in |

### Labels

- Order of what stays: count (dark pill), then name, then price.
- Text shrinks from 12 to 9.5 px and long names shorten ("C. Bolívar",
  "Candelaria") before anything is dropped.
- A localidad's label stands in the middle of its built-up part. A label that is
  on its area comes before a fuller one that spills over, so the price goes
  before the label leaves the middle.
- With the middle off screen, a localidad keeps its label where it was while it
  fits.
- A barrio shows what fits of name, price and count; often only the count.

### Cards

A localidad in view whose name does not fit gets a card beside the city with
name and price, joined to its count by an arrow. Cards never cover the city or a
control. Without room there is no card, and the name shows on hover. Cards and
arrows move with the map (WR-61; the prototype hides the arrows while moving).

The base map's own names of places are left out, so only the data's areas are
named. While the map is panned, labels slide with it and are placed anew every
120 ms, so one may pass under a control for a moment.

### Colour

Nine steps, from blue through green, yellow and orange to red, or a blue to red
scale (values in `src/map/colors.ts`). With five, 18 of the 28 pairs of
neighbouring localidades shared a colour in monthly rent; with nine, 10 do, and
more steps did not lower it. The legend is one bar with the price under each
change of colour.

Localidades are separated by a thin dark line with a white edge, over the streets.

- Fill opacity is 0.68, and 0.27 at the homes level. No opacity control. The fill
  sits under the streets, so streets and names stay readable.
- As blended over streets and blocks, every pair of neighbouring steps passes a colour
  difference check, with normal vision and simulated colour blindness.
- Fewer than 10 homes: grey hatching. From 10 to 29: the figure carries "≈".
- **Ranges (new):** fixed for each operation and price type, set from all barrios
  of the release, so a colour means the same at both levels and under any filter.
  The prototype recalculates them, so they shift as you zoom.
- **With a budget**, colour means the number of homes that fit, and the legend's
  title and ranges say so.

### Moving

Wheel, pinch, drag, buttons and arrow keys; `+` and `-` **(new)**. The map stops
at the city's edge and cannot zoom out past the city view. Speed: NWR-16.

## Filters and list

| Filter | Control |
|---|---|
| Budget or price | Slider over a histogram of matching homes, with an exact number field **(new)** |
| Minimum area | Todas, 40, 60, 90 m² |
| Bedrooms, bathrooms, parking | Minimum buttons (bathrooms and parking **new**) |
| Stratum | 1 to 6, several at once |
| TransMilenio | Any, 500 m, 1 km |
| Amenities, pets **(new)** | Checkboxes under "Más filtros" |
| Barrios | The search box; the map moves to what is chosen; chosen barrios show as removable tags **(new)** |
| Include past adverts **(new)** | Off by default |

Changes apply at once, with the match count above and "Quitar filtros". The
count covers homes with a place on the map, so the counts on the areas add up to
it; a line says how many matching homes have none.

With a budget or price range, colour says how many homes fit. Those steps are
taken from the current result, separately for localidades and barrios.

**List (new):** the homes in view at every level, not zones. Each row: monthly
cost or price, area, rooms, stratum, barrio. Order: lowest price (default),
newest, price per m², area. It loads more as you scroll. Zone figures are in
`/tabla`.

## Detail panel

- **Zone:** name, price, count, price by number of bedrooms, link to the barrio
  page.
- **Home:** price (rent with admin fee, or a note that none is stated), area,
  rooms, parking, stratum, barrio, address, amenities, distances, price per m²
  against the barrio's usual range for its stratum, warnings, price history,
  location, and one "Ver anuncio en ..." button per advert.

The panel stands right of the map; on a phone it covers the lower three
quarters. A pin marks the home. `/aviso/{id}` shows the same on a page, with a
link back to the map for the location. Pasting a portal link in the search box
offers to open that advert. With the map narrow, the legend shows every third
price.

## States

| State | What the person sees |
|---|---|
| First load | Bar and panels, then the base map, then "Cargando precios…" until colours appear |
| Loading detail | The panel with what the map file has, and "Cargando detalles…" |
| Map file failed | "No pudimos cargar los precios." with "Reintentar" |
| Base map failed | Areas and labels on a plain background, and a short notice |
| API unavailable | Map, filters and list work; the panel says "No pudimos cargar los detalles ni el enlace. Intenta más tarde." |
| Too many requests | "Demasiadas consultas. Espera un minuto." |
| Nothing matches | "Ninguna casa coincide." with the filter to loosen |
| Removed advert | "Este aviso ya no está publicado." with homes in the same barrio |
| Zone with little data | "Menos de 10 casas: no calculamos un precio." |

Every loading state ends in content or a message (NWR-14).

## Accessibility and language

- Everything on the map is also in the list or `/tabla`, which are the keyboard
  and screen reader route.
- Search, cards, home labels and controls take focus, with a visible outline;
  `Escape` closes the panel and full screen.
- The match count is announced when filters change.
- Colour is never the only signal: values are in labels, hover and the table.
- Spanish by default, English in the bar. Money as `$2,1 M` in Spanish and
  `$2.1 M` in English; full figures in the panel.

## Open points

| Point | To settle in |
|---|---|
| Typeface and visual identity | Before building |
