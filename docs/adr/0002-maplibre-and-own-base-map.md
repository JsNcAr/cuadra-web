# 0002. MapLibre with a self-hosted base map

Date: 2026-12-29. Status: accepted.

**Context.** The prototype drew with SVG and canvas and was slow. WR-55 asks for
street names and NWR-07 forbids third-party requests.

**Decision.** MapLibre GL JS, with one Protomaps PMTiles file of Bogotá served by
Caddy.

**Considered.** Leaflet: not suited to this many shapes. A hosted tile service:
third-party requests. Our own drawing: the source of the lag.

**Consequences.** About 420 KB of JavaScript and a need for WebGL. OpenStreetMap
attribution. Measurements are in [ARCHITECTURE.md](../ARCHITECTURE.md).
