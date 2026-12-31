import type { Zones } from '../../data/release';
import { messages } from '../../i18n/messages';
import { captions } from './describe';

const localidad: Zones = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { code: '02', name: 'CHAPINERO' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 0],
          ],
        ],
      },
    },
  ],
};

it('builds localidad captions when barrio outlines have not loaded yet', () => {
  const result = captions(
    { localidad, barrio: null },
    { localidad: { '02': { homes: 12, total: 2_000_000, perM2: 40_000 } }, barrio: {} },
    { metric: 'total', minimum: 5, fit: false },
    messages.es.map,
    'es',
  );
  expect(result.localidad['02']?.homes).toBe(12);
  expect(result.localidad['02']?.price).toContain('≈');
  expect(result.barrio).toEqual({});
});
