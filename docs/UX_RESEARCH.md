# UX research: map-first data sites

Looked at 2026-12-29 in a desktop browser at 1440x900, mostly the first screen
plus a click or two. None was tested on a phone, with a keyboard, or through a
whole task.

## Sites

### Bogotá

| Site | What it does | Take | Avoid |
|---|---|---|---|
| [Builker map](https://bogota.builker.com/mapa) | Price per m2 by localidad or barrio; sale/rent and type switches; summary card on the right | Five colour steps; "not enough data" under 30 adverts, with the localidad figure instead | No filters by budget, rooms or area; no listings; most barrios are blank for rent |
| [Mapas Bogotá](https://mapas.bogota.gov.co/) | Official city map; task menu on the left, round controls bottom right | Controls people know: zoom, home, locate, layers, legend | A splash screen before the map; a long menu of tools |
| [SAB rain map](https://app.sab.gov.co/sab/lluvias.htm?boton_menu=1) | Full-screen map with stations over localidad outlines | Legend with named categories always visible; a "how to read this" button | Two legends and several floating boxes |
| [Visor Inmobiliario](https://visorinmobiliario.catastrobogota.gov.co/visor/) | Catastro's prices per m2 for sale and rent | Closest official equivalent. **Did not load from here; please open it** | Not seen |
| [Abrok](https://bogota.abrok.co/mapa-propiedades/arriendo/bogot/page-1) | Filters and cards on the left, clustered pins on the map | Result count; list tied to the map | Needs a search button; no price colouring |

### International

| Site | What it does | Take | Avoid |
|---|---|---|---|
| [NYC ZoLa](https://zola.planning.nyc.gov/) | Zoning map: layers left, map, details right | **Best layout.** Hover names the area, click opens a side panel, the address changes with the selection | Welcome popup; long layer list |
| [PropertyIQ](https://www.propertyiq.app/map) | US home values by area | Level switch, map/table switch, legend with "no data" and the data's date | Figures printed on every area will not fit 1,000 barrios |
| [PadMapper](https://www.padmapper.com/apartments/toronto-on) | Rentals on a map | Price slider with a histogram of how many homes are at each price | Pins piled on each other |
| [Windy](https://www.windy.com/) | Weather layers | Map fills the screen; one-click layer switch; scale in a corner | Many icon controls |
| [Global Nature Watch](https://www.globalforestwatch.org/map/) | Environmental layers | Each layer's legend carries its own control and a plain caveat | Welcome popup; dense |
| [Airly](https://airly.org/map/en/) | Air quality stations | Points that stay readable when zoomed out; scale with worded ends | Popup covering the map |
| [IQAir](https://www.iqair.com/air-quality-map) | Air quality, with a city ranking | A ranked list beside the map answers "where is it lowest" | Banners and shop links |

Idealista's price map refused the request, EPA's EJScreen address did not
resolve, and Resource Watch says it is being archived.

## Suggested design

```
+--------------------------------------------------------------+
| Cuadra   [Arriendo | Venta]   search barrio or paste a link  |
+-------------+----------------------------------+-------------+
| Filters     |                                  | Selected    |
|  budget     |               MAP                | barrio or   |
|  area       |                                  | home:       |
|  rooms      |                                  | figures,    |
|  stratum    |  [legend, "no data", data date]  | portal link |
+-------------+----------------------------------+-------------+
|  List of homes in the current view (collapsible)             |
+--------------------------------------------------------------+
```

The map is the home page. Both side panels collapse.

| Zoom | Shows | Click |
|---|---|---|
| City | Localidades coloured by median price | Zoom in, show figures |
| District | Barrios | Figures and "see homes" |
| Street | Each home as a dot coloured by price per m2 | Home details and portal link |

## Choices that matter

1. **Colour areas, do not blur them.** A classic heat map shows where adverts are
   dense, and interpolating invents prices for places with no data. Coloured
   boundaries, then dots, show only what was measured.
2. **What colour means with a budget.** The median price of homes under your
   budget says little. With a budget set, colour by **how many homes fit**;
   without one, by median price. Counts also need no 30-home minimum, which
   would otherwise blank most barrios once filters are applied.
3. **Filter in the browser.** All 66,814 adverts with coordinates and the main
   filter fields are about 2.2 MB compressed (measured on the old December
   release, without names, links or addresses). Rent alone would be smaller.
   The map could then react instantly, work without the API, and never hit the
   request limit. Details and links would still come from the API. This could
   replace much of the planned API work (FR-39 to FR-46, FR-49); the cost is a
   new release file and a slower first load on a phone.

## Feedback, 2026-12-29

| Site | Liked | Disliked |
|---|---|---|
| NYC ZoLa | What it can do | Parts load slowly or never |
| Builker | | Colour scale hard to read |
| PropertyIQ | The map's design, a favourite | Rendering problems at some widths; two clumsy bars take map space |
| PadMapper | | Many problems |
| Mapas Bogotá | The vector map of the city and its colours | |
| SAB rain map | Ideas for a full screen view | |

Also wanted: bubbles with the number of homes in each zone, following the
filters and zoom, as on
[Fincaraiz](https://www.fincaraiz.com.co/arriendo/bogota/bogota-dc) (map view)
and [Metrocuadrado](https://www.metrocuadrado.com/mapa/apartamentos/arriendo/bogota).
Seen there: Fincaraiz shows large counts over the city; Metrocuadrado mixes
counts and points, turns them into price labels close up, and keeps a list
beside the map.

The three choices above were accepted.
