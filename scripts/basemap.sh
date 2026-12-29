#!/bin/sh
# Cut Bogotá out of a Protomaps daily build into data/basemap/bogota.pmtiles.
# Usage: scripts/basemap.sh YYYYMMDD   (builds: https://maps.protomaps.com/builds/)
# Needs Docker.
set -eu
cd "$(dirname "$0")/.."
date="${1:?give the date of a build, YYYYMMDD}"
mkdir -p data/basemap
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/data/basemap:/out:z" \
  protomaps/go-pmtiles extract "https://build.protomaps.com/$date.pmtiles" /out/bogota.new \
  --bbox=-74.45,4.35,-73.8,4.95
# Swap at the end, so a failed run leaves the old map in place.
mv data/basemap/bogota.new data/basemap/bogota.pmtiles
