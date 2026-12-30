import type { Place } from '../../data/query';
import { sortRows, tableRows } from './rows';

const place = (code: string, name: string): Place => ({
  id: code,
  level: 'barrio',
  code,
  name,
  within: 'Suba',
});
const places = [place('a', 'UNO'), place('b', 'DOS'), place('c', 'TRES')];
const figures = {
  localidad: {},
  barrio: {
    a: { homes: 40, total: 3_000, perM2: 30 },
    b: { homes: 12, total: 1_000, perM2: 20 },
    c: { homes: 5, total: 9_000, perM2: 90 },
  },
};
const rows = tableRows(places, figures, 'barrio', 10);

it('gives every area, and no price where there are too few homes', () => {
  expect(rows.map((r) => [r.name, r.homes, r.total])).toEqual([
    ['Uno', 40, 3_000],
    ['Dos', 12, 1_000],
    ['Tres', 5, null],
  ]);
});

it('sorts both ways, with missing figures last', () => {
  const names = (descending: boolean) => sortRows(rows, 'total', descending).map((r) => r.name);
  expect(names(false)).toEqual(['Dos', 'Uno', 'Tres']);
  expect(names(true)).toEqual(['Uno', 'Dos', 'Tres']);
});
