import { limits, stepOf, type MapFile } from './figures';
import { NO_FILTERS } from './filters';
import { prepare, summarise } from './query';
import { zoneName } from './names';

const zoneFigures = (file: MapFile) => summarise(prepare(file), NO_FILTERS).figures;

/** Five adverts: two of one home, one inactive, one flagged, one in the same barrio. */
const file: MapFile = {
  format: 1,
  release: 'bogota-2027-01',
  operation: 'rent',
  rows: 5,
  localidades: [['01', 'USAQUEN']],
  barrios: [['a', 'BARRIO A']],
  columns: {
    group: [1, 1, 0, 0, 0],
    price: [1000, 2000, 9000, 9000, 4000],
    admin_fee: [100, null, 0, 0, 200],
    area: [10, 10, 10, 10, 20],
    localidad: [0, 0, 0, 0, 0],
    barrio: [0, 0, 0, 0, 0],
    active: [1, 1, 0, 1, 1],
    flagged: [0, 0, 0, 1, 0],
  },
};

it('counts homes once and leaves out inactive and flagged adverts', () => {
  const found = zoneFigures(file).barrio.a;
  // Home one: (1100 and 2000) -> 1550. Home two: 4200. Median of both: 2875.
  expect(found).toEqual({ homes: 2, total: 2875, perM2: 175 });
});

it('leaves the admin fee out of the price per square metre and of sales', () => {
  expect(zoneFigures({ ...file, operation: 'sale' }).localidad['01']?.total).toBe(2750);
});

it('refuses a format it does not know', () => {
  expect(() => zoneFigures({ ...file, format: 2 })).toThrow('format 2');
});

it('splits barrios with enough homes into five steps', () => {
  const barrio = Object.fromEntries(
    Array.from({ length: 11 }, (_, i) => [
      String(i),
      { homes: i ? 10 : 9, total: i * 10, perM2: 0 },
    ]),
  );
  const between = limits({ localidad: {}, barrio }, 'total', 10, 5);
  expect(between).toEqual([20, 40, 60, 80]);
  expect([10, 20, 21, 90].map((v) => stepOf(v, between))).toEqual([0, 0, 1, 4]);
});

it('writes zone names as people do', () => {
  expect(zoneName('localidad', '01', 'USAQUEN')).toBe('Usaquén');
  expect(zoneName('localidad', '15', 'ANTONIO NARIÑO')).toBe('Antonio Nariño');
  expect(zoneName('barrio', 'x', 'SAN BLAS II')).toBe('San Blas II');
  expect(zoneName('barrio', 'x', 'SANTA ANA DE LOS ALPES')).toBe('Santa Ana de los Alpes');
});
