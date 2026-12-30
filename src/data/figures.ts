/** The shape of a map file and of the figures made from it (query.ts). */
export type Operation = 'rent' | 'sale';
export type Level = 'localidad' | 'barrio';

export interface MapFile {
  format: number;
  release: string;
  operation: Operation;
  rows: number;
  localidades: [code: string, name: string][];
  barrios: [code: string, name: string][];
  amenities?: string[];
  columns: {
    lat?: (number | null)[];
    lon?: (number | null)[];
    bedrooms?: (number | null)[];
    bathrooms?: (number | null)[];
    parking?: (number | null)[];
    stratum?: (number | null)[];
    station_m?: (number | null)[];
    amenities?: number[];
    first_seen?: number[];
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

/** The values that split a list into steps holding about as many each. */
function quantiles(values: number[], steps: number): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  return Array.from(
    { length: steps - 1 },
    (_, i) => sorted[Math.floor(((i + 1) / steps) * (sorted.length - 1))] ?? 0,
  );
}

/**
 * Price limits between colour steps, from the barrios with enough homes. One set
 * for both levels and any filter, so a colour always means the same price.
 */
export function limits(
  figures: Figures,
  metric: 'total' | 'perM2',
  minimum: number,
  steps: number,
): number[] {
  return quantiles(
    Object.values(figures.barrio)
      .filter((z) => z.homes >= minimum)
      .map((z) => z[metric]),
    steps,
  );
}

/**
 * Limits for colouring by how many homes fit a budget, one set per level, as a
 * localidad holds many times what a barrio does. Each limit is above the last.
 */
export function countLimits(zones: Record<string, ZoneFigures>, steps: number): number[] {
  let last = 0;
  return quantiles(
    Object.values(zones).map((z) => z.homes),
    steps,
  ).map((limit) => (last = Math.max(limit, last + 1)));
}

/** From 0, the colour step of a value. */
export const stepOf = (value: number, between: number[]) =>
  between.filter((limit) => value > limit).length;
