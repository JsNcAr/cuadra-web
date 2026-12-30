import type { MapFile } from './figures';
import { NO_FILTERS, readFilters, writeFilters, type Filters } from './filters';
import { homeAt, homePoints, listHomes, locate, prepare, summarise, type Order } from './query';

/**
 * Six adverts. One and two are of the same home; four is inactive; five is
 * flagged; six states no admin fee. Coordinates run north, one hundredth apart.
 */
const file: MapFile = {
  format: 1,
  release: 'bogota-2027-01',
  operation: 'rent',
  rows: 6,
  localidades: [
    ['01', 'USAQUEN'],
    ['02', 'CHAPINERO'],
  ],
  barrios: [
    ['a', 'A'],
    ['b', 'B'],
  ],
  amenities: ['gym', 'pets_allowed'],
  columns: {
    group: [1, 1, 0, 0, 0, 0],
    price: [900, 1100, 2000, 3000, 100, 4000],
    admin_fee: [100, 100, 200, 0, 0, null],
    area: [40, 40, 60, 90, 90, 120],
    bedrooms: [1, 1, 2, 3, 3, null],
    bathrooms: [1, 1, 2, 2, 2, 3],
    parking: [0, 0, 1, null, 1, 2],
    stratum: [2, 2, 3, 4, 4, 6],
    station_m: [100, 100, 800, 2000, 100, null],
    amenities: [0, 0, 2, 0, 0, 3],
    first_seen: [10, 30, 20, 40, 50, 5],
    lat: [460000, 0, 1000, 1000, 1000, 1000],
    lon: [-7410000, 0, 0, 0, 0, 0],
    localidad: [0, 0, 0, 1, 1, 1],
    barrio: [0, 0, 0, 1, 1, 1],
    active: [1, 1, 1, 0, 1, 1],
    flagged: [0, 0, 0, 0, 1, 0],
  },
};
const data = prepare(file);
const CITY: [number, number, number, number] = [-75, 4, -74, 5];
const list = (changes: Partial<Filters> = {}, order: Order = 'price') =>
  listHomes(data, { ...NO_FILTERS, ...changes }, CITY, order, 10).rows;
const costs = (changes: Partial<Filters>) => list(changes).map((h) => h.cost);

// Home one: 1000 and 1200. Home three: 2200. Home six: 4000, no fee stated.
it('shows each home once, active and unflagged, with its adverts inside', () => {
  expect(costs({})).toEqual([1000, 2200, 4000]);
  expect(list()[0]?.adverts).toBe(2);
  expect(summarise(data, NO_FILTERS).count).toBe(3);
});

it('adds the admin fee to the monthly cost and says when none is stated', () => {
  expect(costs({ max: 2199 })).toEqual([1000]);
  expect(costs({ max: 2200 })).toEqual([1000, 2200]);
  expect(list().map((h) => h.statesFee)).toEqual([true, true, false]);
});

it('keeps only adverts within the budget of a home', () => {
  const [home] = list({ max: 1100 });
  expect([home?.cost, home?.adverts]).toEqual([1000, 1]);
});

it.each<[string, Partial<Filters>, number[]]>([
  ['a least price', { min: 2000 }, [2200, 4000]],
  ['area', { area: 60 }, [2200, 4000]],
  ['bedrooms', { bedrooms: 2 }, [2200]],
  ['bathrooms', { bathrooms: 3 }, [4000]],
  ['parking', { parking: 1 }, [2200, 4000]],
  ['stratum', { stratum: [2, 6] }, [1000, 4000]],
  ['distance to TransMilenio', { station: 500 }, [1000]],
  ['one amenity', { amenities: ['pets_allowed'] }, [2200, 4000]],
  ['every amenity chosen', { amenities: ['gym', 'pets_allowed'] }, [4000]],
  ['a barrio', { places: ['b'] }, [4000]],
  ['a localidad or a barrio', { places: ['l01', 'b'] }, [1000, 2200, 4000]],
  ['past adverts', { past: true }, [1000, 2200, 3000, 4000]],
])('filters by %s', (_, filters, expected) => {
  expect(costs(filters)).toEqual(expected);
});

it('orders the list', () => {
  const ids = (order: Order) => list({}, order).map((h) => h.cost);
  expect(ids('newest')).toEqual([1000, 2200, 4000]);
  expect(ids('perM2')).toEqual([1000, 4000, 2200]);
  expect(ids('area')).toEqual([4000, 2200, 1000]);
});

it('lists only what is in the view, and no more than asked', () => {
  const found = listHomes(data, NO_FILTERS, [-75, 4.605, -74, 5], 'price', 1);
  expect([found.total, found.rows.map((h) => h.cost)]).toEqual([2, [2200]]);
});

it('places each matching home once, at its cheapest advert', () => {
  const points = homePoints(data, NO_FILTERS);
  expect(points.map((p) => p.cost)).toEqual([1000, 2200, 4000]);
  expect(points[0]).toEqual({ row: 0, longitude: -74.1, latitude: 4.6, cost: 1000, perM2: 23 });
});

it('finds the other adverts of a home, its own first', () => {
  expect(homeAt(data, 1).rows).toEqual([1, 0]);
  expect(homeAt(data, 2).rows).toEqual([2]);
  expect(homeAt(data, 99).rows).toEqual([]);
  expect(homeAt(data, 2).facts?.amenities).toEqual(['pets_allowed']);
});

it('finds the rows an advert from the API could be', () => {
  const wanted = { price: 2000, area: 60, latitude: 4.61, longitude: -74.1 };
  expect(locate(data, wanted)).toEqual([2]);
  expect(locate(data, { ...wanted, price: 2001 })).toEqual([]);
  expect(locate(data, { ...wanted, latitude: null })).toEqual([]);
});

it('gives each area the homes that match, adding up to the count', () => {
  const { figures, count } = summarise(data, { ...NO_FILTERS, area: 60 });
  expect(figures.barrio.a?.homes).toBe(1);
  expect(Object.values(figures.localidad).reduce((n, z) => n + z.homes, 0)).toBe(count);
});

it('draws the histogram without the budget, so it shows what a wider one would add', () => {
  const sum = (filters: Partial<Filters>) =>
    summarise(data, { ...NO_FILTERS, ...filters }).histogram.bins.reduce((a, b) => a + b, 0);
  expect([sum({ max: 1000 }), sum({ area: 60 })]).toEqual([3, 2]);
});

it('leaves homes with no place out of the count and the list, and says how many', () => {
  const columns = { ...file.columns, localidad: [null, null, 0, 1, 1, 1] };
  const found = prepare({ ...file, columns });
  const { count, unmapped, figures } = summarise(found, NO_FILTERS);
  expect([count, unmapped]).toEqual([2, 1]);
  expect(Object.values(figures.localidad).reduce((n, z) => n + z.homes, 0)).toBe(count);
  expect(listHomes(found, NO_FILTERS, CITY, 'price', 10).total).toBe(count);
});

it('says which filter to loosen when nothing matches', () => {
  // Without the area there is one home; without the budget, two.
  const found = summarise(data, { ...NO_FILTERS, area: 60, max: 1500 });
  expect([found.count, found.loosen]).toEqual([0, 'max']);
});

it('keeps the filters in the address, beside what else is there', () => {
  const filters: Filters = {
    ...NO_FILTERS,
    max: 2_500_000,
    bedrooms: 2,
    stratum: [3, 4],
    amenities: ['gym'],
    places: ['l01', 'b'],
    past: true,
  };
  const written = writeFilters(new URLSearchParams('op=venta'), filters);
  expect(written.get('op')).toBe('venta');
  expect(readFilters(new URLSearchParams(written.toString()))).toEqual(filters);
  expect(writeFilters(written, NO_FILTERS).toString()).toBe('op=venta');
});

it('ignores nonsense in an address', () => {
  const read = readFilters(new URLSearchParams('max=abc&hab=-2&estrato=9,x'));
  expect(read).toEqual(NO_FILTERS);
});
