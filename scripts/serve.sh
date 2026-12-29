#!/bin/sh
# Build the site and serve it with Caddy (in Docker) on http://localhost:4310,
# with the same headers as on a server.
set -eu
cd "$(dirname "$0")/.."
port="${1:-4310}"
files="$(realpath "${CUADRA_FILES_DIR:-../cuadra-api/data/releases}")"
basemap="$(realpath "${CUADRA_BASEMAP_DIR:-data/basemap}")"
npm run --silent build
config="$(mktemp)"
trap 'rm -f "$config"' EXIT
{
  printf '{\n\tadmin off\n\tauto_https off\n}\n'
  CUADRA_WEB_SITE=":$port" CUADRA_WEB_DIR=/srv CUADRA_BASEMAP_DIR=/basemap \
    CUADRA_FILES_DIR=/files node scripts/render-deploy.mjs
} >"$config"
chmod 644 "$config"
docker run --rm --init -p "127.0.0.1:$port:$port" \
  -v "$PWD/dist:/srv:ro,z" -v "$basemap:/basemap:ro,z" \
  -v "$files:/files:ro,z" -v "$config:/etc/caddy/Caddyfile:ro,z" caddy:2
