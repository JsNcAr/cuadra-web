# Launch checks

Run on 2026-12-29 against release `bogota-2026-12-r2`, on the maintainer's
computer.

| Requirement | Checked | Result |
|---|---|---|
| NWR-03 accessibility | axe with WCAG 2.2 AA rules on every page and on the list, home and menu; a script tabbing through the map, table and data pages | No violation with the menu closed; every stop visible with a focus ring. A pass by a person with a screen reader is still to do |
| NWR-04 widths | US-01 to US-04 at 360, 1280, 1440, 1920 and 2560 px | Done; on narrow phones the menu opened off screen, now fixed |
| NWR-05 browsers | Browser tests in Chromium, Firefox and WebKit | All pass. Real Safari and a real phone are still to do |
| NWR-06 speed | Lighthouse, through Caddy | Desktop: performance 97 to 100, LCP at most 1.0 s. Phone, throttled: the map's LCP is 5.0 s and the table's 3.2 s, over the 2.5 s target |
| NWR-07, NWR-08 privacy | Cookies, storage, requests and policy messages on every page | No cookie, nothing stored, no outside request, no violation |
| NWR-09, NWR-10, NWR-14 states | `e2e/states.spec.ts` | Pass |
| NWR-16 smoothness | Frames a second while dragging and zooming, headless, at 1280x720 and 1920x1080 | Chromium 54 or more. Firefox 30 or more, except at 1920x1080 with dense homes (drag, 26) and barrios (zoom, 24) |

## Known gaps

- **Phone load.** The first view downloads about 900 KB, of which 180 KB are
  barrio outlines that are not drawn yet. Loading them when the zoom needs them
  is the first thing to try.
- **Firefox on large screens.** Check in a real window; the spacing rule in
  [ROADMAP.md](ROADMAP.md#to-test-later) would lighten the barrio level.
