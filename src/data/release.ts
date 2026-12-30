/** The release files the site reads, served as they are (cuadra-api, docs/MAP_FILE.md). */
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { Operation } from './figures';

export type Zones = FeatureCollection<Polygon | MultiPolygon, { code: string; name: string }>;

export interface Release {
  /** When the portals were last read in full. */
  date: Date;
  /** Fewer homes than this get no price (FR-26). */
  minimum: number;
}

interface Metadata {
  built_at: string;
  min_sample: number;
  stats: { last_full_crawl: Record<string, string | null> };
}

async function json<T>(url: string, signal?: AbortSignal): Promise<T> {
  const timeout = AbortSignal.timeout(30_000);
  const response = await fetch(url, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return (await response.json()) as T;
}

/** Which release is served now. Everything else is named after it. */
export async function loadCurrent(files: string, signal?: AbortSignal): Promise<string> {
  return (await json<{ release: string }>(`${files}/latest.json`, signal)).release;
}

export async function loadRelease(
  files: string,
  name: string,
  signal?: AbortSignal,
): Promise<Release> {
  const metadata = await json<Metadata>(`${files}/${name}/metadata.json`, signal);
  const crawls = Object.values(metadata.stats.last_full_crawl).filter((d) => d !== null);
  return {
    date: new Date(crawls.sort().at(-1) ?? metadata.built_at),
    minimum: metadata.min_sample,
  };
}

export async function loadZones(
  files: string,
  release: string,
  signal?: AbortSignal,
): Promise<{ localidad: Zones; barrio: Zones }> {
  const [localidad, barrio] = await Promise.all(
    ['localidades', 'barrios'].map((n) =>
      json<Zones>(`${files}/${release}/zones_${n}.geojson`, signal),
    ),
  );
  if (!localidad || !barrio) throw new Error('zones are missing');
  // Sumapaz is rural and far south of the city.
  localidad.features = localidad.features.filter((f) => f.properties.code !== '20');
  return { localidad, barrio };
}

export interface Advert {
  row: number;
  id: string;
  url: string | null;
}

/** As cuadra-api writes them (webfiles.py). */
interface Links {
  first_row: number;
  id: string[];
  url: (string | null)[];
}
const LINKS_PER_FILE = 5000;

/** The identifier and portal link of rows of a map file, without the API. */
export async function loadLinks(
  files: string,
  release: string,
  operation: Operation,
  rows: number[],
  signal?: AbortSignal,
): Promise<Advert[]> {
  const parts = new Map(
    await Promise.all(
      [...new Set(rows.map((row) => Math.floor(row / LINKS_PER_FILE)))].map(async (part) => {
        const url = `${files}/${release}/links_${operation}_${part}.json`;
        return [part, await json<Links>(url, signal)] as const;
      }),
    ),
  );
  return rows.flatMap((row) => {
    const links = parts.get(Math.floor(row / LINKS_PER_FILE));
    const id = links?.id[row - links.first_row];
    return links && id ? { row, id, url: links.url[row - links.first_row] ?? null } : [];
  });
}
