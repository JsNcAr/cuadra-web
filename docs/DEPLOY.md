# Deploying the website

One Caddy site serves the pages, the API, the release files and the base map.
Deploy [cuadra-api](https://github.com/JsNcAr/cuadra-api/blob/main/docs/DEPLOY.md)
first (its service, database and first release), then this. Not yet tried on a
real server.

The site is built at home and copied over, so the server needs no Node.

## Once

At home, in this repository:

```sh
cp deploy/deploy.env.example deploy/deploy.env   # then edit every value
cp .env.example .env                             # contact and public address
npm ci
scripts/basemap.sh YYYYMMDD                      # needs Docker
mkdir -p deploy/build
(set -a; . deploy/deploy.env; set +a; node scripts/render-deploy.mjs) >deploy/build/cuadra.caddy
```

On the server, create the two folders, owned by the account you copy with and
readable by Caddy:

```sh
sudo mkdir -p WEB_DIR BASEMAP_DIR
sudo chown "$USER": WEB_DIR BASEMAP_DIR
```

Copy the base map and the site file:

```sh
rsync -a data/basemap/bogota.pmtiles SERVER:BASEMAP_DIR/
scp deploy/build/cuadra.caddy SERVER:
```

On the server, import `cuadra.caddy` from your Caddy configuration **instead of**
cuadra-api's `deploy/build/Caddyfile`, run `caddy validate` and reload Caddy.
Point the host name's DNS record at the server; Caddy gets the certificate once
ports 80 and 443 reach it.

## Publish the website

```sh
npm run verify
rsync -a dist/assets dist/fonts SERVER:WEB_DIR/
rsync -a --delay-updates dist/ SERVER:WEB_DIR/
```

Built files go first, so no page asks for one that is not there yet. Old ones are
kept, so pages already open keep working; delete `WEB_DIR/assets` now and then
and publish again.

## Check

- `https://HOST/` shows the map with its streets, and `/health` answers.
- A home opens with its details; `/api/v1/docs` loads.
- `/datos` lists the downloads and one downloads.
- A shared link to `/metodologia` shows its title and the picture.
- The rate limit counts real visitors: the `429` of one network must not affect
  another.
