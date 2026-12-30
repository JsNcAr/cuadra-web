/**
 * Figures per zone from a map file, with the rules of the release
 * (cuadra-api, docs/MAP_FILE.md): active, unflagged adverts with a price and an
 * area; one value per home, the median of its adverts; then the median of homes.
 */
export type Operation = 'rent' | 'sale';
export type Level = 'localidad' | 'barrio';

export interface MapFile {
  format: number;
  release: string;
  operation: Operation;
  rows: number;
  localidades: [code: string, name: string][];
  barrios: [code: string, name: string][];
  columns: {
    group: number[];
    price: (number | null)[];
    admin_fee: (number | null)[];
    area: (number | null)[];
    localidad: (number | null)[];
    barrio: (number | null)[];
    active: number[];
    flagged: number[];
  };
}

export interface ZoneFigures {
  homes: number;
  /** Monthly rent with the admin fee, or sale price. */
  total: number;
  /** Price per square metre, without the admin fee, as the release has it. */
  perM2: number;
}

export type Figures = Record<Level, Record<string, ZoneFigures>>;

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  const high = sorted[middle] ?? 0;
  return sorted.length % 2 ? high : ((sorted[middle - 1] ?? high) + high) / 2;
}

type Homes = Map<number, { total: number[]; perM2: number[] }>;

export function zoneFigures(file: MapFile): Figures {
  if (file.format !== 1) throw new Error(`unknown map file format ${file.format}`);
  const { columns: c } = file;
  const zones = { localidad: new Map<number, Homes>(), barrio: new Map<number, Homes>() };

  for (let i = 0; i < file.rows; i++) {
    const price = c.price[i];
    const area = c.area[i];
    if (!c.active[i] || c.flagged[i] || !price || !area) continue;
    const fee = file.operation === 'rent' ? (c.admin_fee[i] ?? 0) : 0;
    // Adverts of one home share a group above 0; the others are their own home.
    const group = c.group[i] ?? 0;
    const home = group > 0 ? group : -1 - i;
    for (const level of ['localidad', 'barrio'] as const) {
      const zone = c[level][i];
      if (zone === null || zone === undefined) continue;
      let homes = zones[level].get(zone);
      if (!homes)
        zones[level].set(zone, (homes = new Map<number, { total: number[]; perM2: number[] }>()));
      let values = homes.get(home);
      if (!values) homes.set(home, (values = { total: [], perM2: [] }));
      values.total.push(price + fee);
      values.perM2.push(price / area);
    }
  }

  const summarise = (found: Map<number, Homes>, names: [string, string][]) =>
    Object.fromEntries(
      [...found].map(([zone, homes]) => {
        const all = [...homes.values()];
        const figures: ZoneFigures = {
          homes: all.length,
          total: Math.round(median(all.map((h) => median(h.total)))),
          perM2: Math.round(median(all.map((h) => median(h.perM2)))),
        };
        return [names[zone]?.[0] ?? '', figures];
      }),
    );

  return {
    localidad: summarise(zones.localidad, file.localidades),
    barrio: summarise(zones.barrio, file.barrios),
  };
}

/**
 * The limits between colour steps: quantiles of the barrios with enough homes,
 * so each colour holds about as many of them. One set for both levels, so a
 * colour always means the same.
 */
export function limits(
  figures: Figures,
  metric: 'total' | 'perM2',
  minimum: number,
  steps: number,
): number[] {
  const values = Object.values(figures.barrio)
    .filter((z) => z.homes >= minimum)
    .map((z) => z[metric])
    .sort((a, b) => a - b);
  return Array.from(
    { length: steps - 1 },
    (_, i) => values[Math.floor(((i + 1) / steps) * (values.length - 1))] ?? 0,
  );
}

/** From 0, the colour step of a value. */
export const stepOf = (value: number, between: number[]) =>
  between.filter((limit) => value > limit).length;
