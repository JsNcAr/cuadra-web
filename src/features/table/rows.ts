import type { Figures, Level } from '../../data/figures';
import { zoneName } from '../../data/names';
import type { Place } from '../../data/query';

export interface Row {
  id: string;
  name: string;
  /** The localidad of a barrio. */
  within: string | null;
  homes: number;
  /** Null with too few homes for a price. */
  total: number | null;
  perM2: number | null;
}

export type Column = 'name' | 'within' | 'homes' | 'total' | 'perM2';

export function tableRows(places: Place[], figures: Figures, level: Level, minimum: number): Row[] {
  return places
    .filter((place) => place.level === level)
    .map((place) => {
      const zone = figures[level][place.code];
      const priced = !!zone && zone.homes >= minimum;
      return {
        id: place.id,
        name: zoneName(level, place.code, place.name),
        within: place.within,
        homes: zone?.homes ?? 0,
        total: priced ? zone.total : null,
        perM2: priced ? zone.perM2 : null,
      };
    });
}

/** Rows without a figure go last whichever way it is sorted. */
export function sortRows(rows: Row[], column: Column, descending: boolean): Row[] {
  const direction = descending ? -1 : 1;
  return [...rows].sort((a, b) => {
    const [x, y] = [a[column], b[column]];
    if (x === y) return a.name.localeCompare(b.name, 'es');
    if (x === null) return 1;
    if (y === null) return -1;
    return direction * (typeof x === 'string' ? x.localeCompare(String(y), 'es') : x - Number(y));
  });
}
