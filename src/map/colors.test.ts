/**
 * WR-54: neighbouring steps can be told apart as they look on the map, that is
 * blended over the base map, with and without colour blindness.
 */
import { FILL_OPACITY, SCALES } from './colors';
import { FLAVOR } from './style';

type Triple = [number, number, number];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Triple;
const linear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const dot = (a: Triple, b: Triple) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function oklab(c: Triple): Triple {
  const l = Math.cbrt(dot(c, [0.4122214708, 0.5363325363, 0.0514459929]));
  const m = Math.cbrt(dot(c, [0.2119034982, 0.6806995451, 0.1073969566]));
  const s = Math.cbrt(dot(c, [0.0883024619, 0.2817188376, 0.6299787005]));
  return [
    dot([l, m, s], [0.2104542553, 0.793617785, -0.0040720468]),
    dot([l, m, s], [1.9779984951, -2.428592205, 0.4505937099]),
    dot([l, m, s], [0.0259040371, 0.7827717662, -0.808675766]),
  ];
}

// Machado et al. 2009, severity 1.
const DEFICIENCY: Triple[][] = [
  [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
];
const seen = (c: Triple, matrix: Triple[]) =>
  matrix.map((row) => Math.min(1, Math.max(0, dot(c, row)))) as Triple;

// Everything a fill can lie on; the streets are drawn above it.
const BENEATH = [
  FLAVOR.earth,
  FLAVOR.park_a,
  FLAVOR.park_b,
  FLAVOR.buildings,
  FLAVOR.school,
  FLAVOR.industrial,
  '#ffffff',
];

it.each(Object.entries(SCALES))('keeps the %s scale readable on the map', (_, scale) => {
  for (const ground of BENEATH) {
    const shown = scale.map(
      (hex) =>
        rgb(hex).map((c, i) =>
          linear(FILL_OPACITY * c + (1 - FILL_OPACITY) * (rgb(ground)[i] ?? 0)),
        ) as Triple,
    );
    const views = [
      { colors: shown.map(oklab), least: 0.1 },
      ...DEFICIENCY.map((m) => ({ colors: shown.map((c) => oklab(seen(c, m))), least: 0.06 })),
    ];
    for (const { colors, least } of views) {
      colors.slice(1).forEach((color, i) => {
        const before = colors[i] ?? color;
        const apart = Math.hypot(...color.map((v, k) => v - (before[k] ?? 0)));
        expect(apart, `steps ${i + 1} and ${i + 2} over ${ground}`).toBeGreaterThan(least);
      });
    }
  }
});
