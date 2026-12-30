/**
 * Filtering and figures over a map file, with the rules of the release
 * (cuadra-api, docs/MAP_FILE.md): adverts that are active (unless past ones are
 * asked for), not flagged, with a price and an area; one value per home, the
 * median of its adverts; then the median of homes. Pure: the worker runs it.
 */
import { zoneName } from './names';
import { median, type Figures, type Level, type MapFile, type ZoneFigures } from './figures';
import { activeFilters, NO_FILTERS, type Filters } from './filters';

interface Advert {
  /** Its row in the map file. */
  row: number;
  /** Adverts of one home share it. */
  home: number;
  price: number;
  /** Price with the admin fee for rent. */
  cost: number;
  statesFee: boolean;
  area: number;
  bedrooms: number | null;
  bathrooms: number | null;
  parking: number | null;
  stratum: number | null;
  station: number | null;
  amenities: number;
  firstSeen: number;
  active: boolean;
  localidad: string | null;
  barrio: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface Place {
  /** As in the filters: localidades start with "l". */
  id: string;
  level: Level;
  code: string;
  name: string;
  /** The localidad of a barrio, to tell equal names apart. */
  within: string | null;
}

export interface Dataset {
  operation: MapFile['operation'];
  adverts: Advert[];
  /** By row, flagged adverts included: the group and whether it is active. */
  group: number[];
  active: number[];
  amenities: string[];
  places: Place[];
}

const localidadName = (localidad: [string, string] | undefined) =>
  localidad ? zoneName('localidad', ...localidad) : null;

export function prepare(file: MapFile): Dataset {
  if (file.format !== 1) throw new Error(`unknown map file format ${file.format}`);
  const { columns: c } = file;
  // Coordinates are written as differences from the last one present.
  const running = (values: (number | null)[] | undefined) => {
    let total = 0;
    return (values ?? []).map((step) => (step === null ? null : (total += step) / 1e5));
  };
  const latitudes = running(c.lat);
  const longitudes = running(c.lon);
  const within = new Map<number, number>();
  const adverts: Advert[] = [];

  for (let i = 0; i < file.rows; i++) {
    const localidad = c.localidad[i] ?? null;
    const barrio = c.barrio[i] ?? null;
    if (barrio !== null && localidad !== null) within.set(barrio, localidad);
    const price = c.price[i];
    const area = c.area[i];
    if (c.flagged[i] || !price || !area) continue;
    const fee = file.operation === 'rent' ? (c.admin_fee[i] ?? null) : null;
    const group = c.group[i] ?? 0;
    adverts.push({
      row: i,
      home: group > 0 ? group : -1 - i,
      price,
      cost: price + (fee ?? 0),
      statesFee: file.operation === 'sale' || fee !== null,
      area,
      bedrooms: c.bedrooms?.[i] ?? null,
      bathrooms: c.bathrooms?.[i] ?? null,
      parking: c.parking?.[i] ?? null,
      stratum: c.stratum?.[i] ?? null,
      station: c.station_m?.[i] ?? null,
      amenities: c.amenities?.[i] ?? 0,
      firstSeen: c.first_seen?.[i] ?? 0,
      active: Boolean(c.active[i]),
      localidad: localidad === null ? null : (file.localidades[localidad]?.[0] ?? null),
      barrio: barrio === null ? null : (file.barrios[barrio]?.[0] ?? null),
      latitude: latitudes[i] ?? null,
      longitude: longitudes[i] ?? null,
    });
  }

  const places: Place[] = [
    ...file.localidades.map(([code, name]) => ({
      id: `l${code}`,
      level: 'localidad' as const,
      code,
      name,
      within: null,
    })),
    ...file.barrios.map(([code, name], i) => ({
      id: code,
      level: 'barrio' as const,
      code,
      name,
      within: localidadName(file.localidades[within.get(i) ?? -1]),
    })),
  ];
  return {
    operation: file.operation,
    adverts,
    group: c.group,
    active: c.active,
    amenities: file.amenities ?? [],
    places,
  };
}

// Bits past the 32nd do not fit the bitwise operators.
const hasBit = (bits: number, i: number) => i >= 0 && Math.floor(bits / 2 ** i) % 2 === 1;

function matcher(data: Dataset, f: Filters): (advert: Advert) => boolean {
  const wanted = f.amenities.map((name) => data.amenities.indexOf(name));
  const places = new Set(f.places);
  const atLeast = (value: number | null, least: number) =>
    !least || (value !== null && value >= least);
  return (a) =>
    (f.past || a.active) &&
    (f.min === null || a.cost >= f.min) &&
    (f.max === null || a.cost <= f.max) &&
    a.area >= f.area &&
    atLeast(a.bedrooms, f.bedrooms) &&
    atLeast(a.bathrooms, f.bathrooms) &&
    atLeast(a.parking, f.parking) &&
    (!f.stratum.length || (a.stratum !== null && f.stratum.includes(a.stratum))) &&
    (!f.station || (a.station !== null && a.station <= f.station)) &&
    wanted.every((i) => hasBit(a.amenities, i)) &&
    (!places.size ||
      (a.barrio !== null && places.has(a.barrio)) ||
      (a.localidad !== null && places.has(`l${a.localidad}`)));
}

/** Without a localidad there is nowhere to count or show an advert. */
const mapped = (advert: Advert) => advert.localidad !== null;

function byHome(adverts: Advert[]): Map<number, Advert[]> {
  const homes = new Map<number, Advert[]>();
  for (const advert of adverts) {
    const found = homes.get(advert.home);
    if (found) found.push(advert);
    else homes.set(advert.home, [advert]);
  }
  return homes;
}

const matching = (data: Dataset, filters: Filters) => data.adverts.filter(matcher(data, filters));

const countHomes = (adverts: Advert[]) => new Set(adverts.map((a) => a.home)).size;

export interface Summary {
  figures: Figures;
  /** Homes that match and are in a localidad; the areas add up to it. */
  count: number;
  /** Matching homes with no place on the map, in no count or list. */
  unmapped: number;
  /** Homes by cost under every filter but the budget, from `from` to `to`. */
  histogram: { bins: number[]; from: number; to: number };
  /** With no match: the filter whose removal gives the most homes. */
  loosen: keyof Filters | null;
}

const BINS = 30;

export function summarise(data: Dataset, filters: Filters): Summary {
  const all = matching(data, filters);
  const found = all.filter(mapped);
  const zones = (level: Level) => {
    const groups = new Map<string, Advert[]>();
    for (const advert of found) {
      const code = advert[level];
      if (code === null) continue;
      const list = groups.get(code);
      if (list) list.push(advert);
      else groups.set(code, [advert]);
    }
    return Object.fromEntries(
      [...groups].map(([code, adverts]) => {
        const homes = [...byHome(adverts).values()];
        const of = (value: (a: Advert) => number) =>
          Math.round(median(homes.map((home) => median(home.map(value)))));
        const figures: ZoneFigures = {
          homes: homes.length,
          total: of((a) => a.cost),
          perM2: of((a) => a.price / a.area),
        };
        return [code, figures];
      }),
    );
  };

  const costs = [
    ...byHome(matching(data, { ...filters, min: null, max: null }).filter(mapped)).values(),
  ]
    .map((home) => median(home.map((a) => a.cost)))
    .sort((a, b) => a - b);
  // The dearest homes would squash everyone else into one bar.
  const from = costs[0] ?? 0;
  const to = costs[Math.floor(0.97 * (costs.length - 1))] ?? 0;
  const bins = Array<number>(BINS).fill(0);
  for (const cost of costs) {
    const bin = Math.min(BINS - 1, Math.floor(((cost - from) / (to - from || 1)) * BINS));
    bins[bin] = (bins[bin] ?? 0) + 1;
  }

  const count = countHomes(found);
  let loosen: Summary['loosen'] = null;
  if (!count) {
    let most = 0;
    for (const key of activeFilters(filters)) {
      const without = { ...filters, [key]: NO_FILTERS[key] };
      if (key === 'min' || key === 'max') Object.assign(without, { min: null, max: null });
      const n = countHomes(matching(data, without).filter(mapped));
      if (n > most) [most, loosen] = [n, key];
    }
  }
  return {
    figures: { localidad: zones('localidad'), barrio: zones('barrio') },
    count,
    unmapped: countHomes(all) - count,
    histogram: { bins, from, to },
    loosen,
  };
}

export const ORDERS = ['price', 'newest', 'perM2', 'area'] as const;
export type Order = (typeof ORDERS)[number];

export interface HomeRow {
  id: number;
  /** Of the advert that speaks for the home. */
  row: number;
  cost: number;
  statesFee: boolean;
  area: number;
  bedrooms: number | null;
  stratum: number | null;
  barrio: string | null;
  /** Adverts of this home that match. */
  adverts: number;
}

/** West, south, east, north. */
export type Bounds = [number, number, number, number];

/** Each matching home on the map, with the advert that speaks for it: the cheapest. */
function chosen(data: Dataset, filters: Filters) {
  return [...byHome(matching(data, filters).filter(mapped))].map(([id, adverts]) => ({
    id,
    adverts,
    first: adverts.reduce((a, b) => (b.cost < a.cost ? b : a)),
  }));
}

export interface HomePoint {
  row: number;
  longitude: number;
  latitude: number;
  cost: number;
  perM2: number;
}

/** Where the matching homes are, for the map. */
export function homePoints(data: Dataset, filters: Filters): HomePoint[] {
  return chosen(data, filters).flatMap(({ first }) =>
    first.longitude === null || first.latitude === null
      ? []
      : {
          row: first.row,
          longitude: first.longitude,
          latitude: first.latitude,
          cost: first.cost,
          perM2: Math.round(first.price / first.area),
        },
  );
}

/** The matching homes inside the view, one row each, in the order asked. */
export function listHomes(
  data: Dataset,
  filters: Filters,
  bounds: Bounds,
  order: Order,
  limit: number,
): { rows: HomeRow[]; total: number } {
  const [west, south, east, north] = bounds;
  const rows: (HomeRow & { key: number })[] = [];
  for (const { id, adverts, first } of chosen(data, filters)) {
    const { latitude: y, longitude: x } = first;
    if (x === null || y === null || x < west || x > east || y < south || y > north) continue;
    const key = {
      price: first.cost,
      newest: -Math.max(...adverts.map((a) => a.firstSeen)),
      perM2: first.price / first.area,
      area: -first.area,
    }[order];
    rows.push({
      key,
      id,
      row: first.row,
      cost: first.cost,
      statesFee: first.statesFee,
      area: first.area,
      bedrooms: first.bedrooms,
      stratum: first.stratum,
      barrio: first.barrio,
      adverts: adverts.length,
    });
  }
  rows.sort((a, b) => a.key - b.key || a.id - b.id);
  const shown = rows.slice(0, limit).map((row): HomeRow => row);
  return { rows: shown, total: rows.length };
}

/** What the map file says of one advert, for while the API has not answered. */
export interface Facts {
  price: number;
  area: number;
  bedrooms: number | null;
  bathrooms: number | null;
  parking: number | null;
  stratum: number | null;
  barrio: string | null;
  amenities: string[];
  latitude: number | null;
  longitude: number | null;
}

/** The rows of the home an advert belongs to, its own first. */
export function homeAt(data: Dataset, row: number): { rows: number[]; facts: Facts | null } {
  const group = data.group[row] ?? 0;
  const others =
    group > 0
      ? data.group.flatMap((g, i) => (g === group && i !== row && data.active[i] ? i : []))
      : [];
  const advert = data.adverts.find((a) => a.row === row);
  const facts = advert && {
    price: advert.price,
    area: advert.area,
    bedrooms: advert.bedrooms,
    bathrooms: advert.bathrooms,
    parking: advert.parking,
    stratum: advert.stratum,
    barrio: advert.barrio,
    amenities: data.amenities.filter((_, i) => hasBit(advert.amenities, i)),
    latitude: advert.latitude,
    longitude: advert.longitude,
  };
  return {
    rows: group >= 0 && row < data.group.length ? [row, ...others] : [],
    facts: facts ?? null,
  };
}

export interface Wanted {
  price: number;
  area: number;
  latitude: number | null;
  longitude: number | null;
}

/** Rows that could be the advert the API described; the link files say which is. */
export function locate(data: Dataset, wanted: Wanted): number[] {
  const near = (a: number | null, b: number | null) =>
    a === null || b === null ? a === b : Math.abs(a - b) < 2e-4;
  return data.adverts
    .filter(
      (a) =>
        a.price === wanted.price &&
        Math.abs(a.area - wanted.area) < 0.5 &&
        near(a.latitude, wanted.latitude) &&
        near(a.longitude, wanted.longitude),
    )
    .map((a) => a.row);
}
