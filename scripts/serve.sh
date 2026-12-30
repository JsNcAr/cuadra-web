#!/bin/sh
# Build the site and serve it with Caddy (in Docker) on http://localhost:4310,
# with the same headers as on a server. A cuadra-api running on this machine is
# passed on from CUADRA_API_PORT (8000).
set -eu
cd "$(dirname "$0")/.."
port="${1:-4310}"
files="$(realpath "${CUADRA_FILES_DIR:-../cuadra-api/data/releases}")"
basemap="$(realpath "${CUADRA_BASEMAP_DIR:-data/basemap}")"
npm run --silent build
config="$(mktemp)"
trap 'rm -f "$config"' EXIT
{
  printf '{\n\tadmin off\n\tauto_https off\n\tdefault_bind 127.0.0.1\n}\n'
  CUADRA_WEB_SITE=":$port" CUADRA_WEB_DIR=/srv CUADRA_BASEMAP_DIR=/basemap \
    CUADRA_FILES_DIR=/files CUADRA_API_PORT="${CUADRA_API_PORT:-8000}" node scripts/render-deploy.mjs
} >"$config"
chmod 644 "$config"
# The host's network, to reach the API, which listens to this machine only.
docker run --rm --init --network host \
  -v "$PWD/dist:/srv:ro,z" -v "$basemap:/basemap:ro,z" \
  -v "$files:/files:ro,z" -v "$config:/etc/caddy/Caddyfile:ro,z" caddy:2
