/** What the person asked for, and how it is written in the address (WR-12). */
export interface Filters {
  /** Monthly cost with the admin fee, or sale price. */
  min: number | null;
  max: number | null;
  area: number;
  bedrooms: number;
  bathrooms: number;
  parking: number;
  stratum: number[];
  /** Metres to a TransMilenio station; 0 for any. */
  station: number;
  amenities: string[];
  /** Zone codes; a home in any of them matches. Localidades start with "l". */
  places: string[];
  past: boolean;
}

export const NO_FILTERS: Filters = {
  min: null,
  max: null,
  area: 0,
  bedrooms: 0,
  bathrooms: 0,
  parking: 0,
  stratum: [],
  station: 0,
  amenities: [],
  places: [],
  past: false,
};

const NUMBERS = {
  min: 'min',
  max: 'max',
  area: 'area',
  bedrooms: 'hab',
  bathrooms: 'banos',
  parking: 'parq',
  station: 'tm',
} as const;
const LISTS = { stratum: 'estrato', amenities: 'com', places: 'zonas' } as const;

export function readFilters(params: URLSearchParams): Filters {
  const number = (name: string) => {
    const value = Number(params.get(name));
    return Number.isFinite(value) && value > 0 ? value : 0;
  };
  const list = (name: string) => params.get(name)?.split(',').filter(Boolean) ?? [];
  return {
    min: number(NUMBERS.min) || null,
    max: number(NUMBERS.max) || null,
    area: number(NUMBERS.area),
    bedrooms: number(NUMBERS.bedrooms),
    bathrooms: number(NUMBERS.bathrooms),
    parking: number(NUMBERS.parking),
    station: number(NUMBERS.station),
    stratum: list(LISTS.stratum)
      .map(Number)
      .filter((n) => n >= 1 && n <= 6),
    amenities: list(LISTS.amenities),
    places: list(LISTS.places),
    past: params.get('pasados') === '1',
  };
}

/** The address with these filters; everything else in it is kept. */
export function writeFilters(params: URLSearchParams, filters: Filters): URLSearchParams {
  const next = new URLSearchParams(params);
  const put = (name: string, value: string) => {
    if (value) next.set(name, value);
    else next.delete(name);
  };
  for (const [key, name] of Object.entries(NUMBERS)) {
    const value = filters[key as keyof typeof NUMBERS];
    put(name, value ? String(value) : '');
  }
  for (const [key, name] of Object.entries(LISTS)) {
    put(name, filters[key as keyof typeof LISTS].join(','));
  }
  put('pasados', filters.past ? '1' : '');
  return next;
}

/** How many filters are on; the budget counts once. */
export function activeFilters(filters: Filters): (keyof Filters)[] {
  return (Object.keys(NO_FILTERS) as (keyof Filters)[]).filter((key) => {
    const value = filters[key];
    return Array.isArray(value) ? value.length > 0 : value !== NO_FILTERS[key];
  });
}
