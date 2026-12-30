/**
 * Where each localidad's label should stand: the middle of the roomiest
 * label-shaped rectangle in its built-up part (inside it and inside a barrio).
 * Run after the boundaries change:
 *   node scripts/label-centres.mjs ../cuadra-api/data/releases/<release> > src/map/labels/centres.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2];
if (!folder) throw new Error('usage: node scripts/label-centres.mjs <release folder>');
const read = (name) => JSON.parse(readFileSync(join(folder, `zones_${name}.geojson`), 'utf8'));

const mercator = ([longitude, latitude]) => {
  const sine = Math.sin((latitude * Math.PI) / 180);
  return [(longitude + 180) / 360, 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)];
};
const degrees = ([x, y]) => [
  x * 360 - 180,
  (Math.atan(Math.sinh((0.5 - y) * 2 * Math.PI)) * 180) / Math.PI,
];
const ringsOf = ({ geometry }) =>
  (geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat()).map((ring) =>
    ring.map(mercator),
  );
const boxOf = (rings) => {
  const points = rings.flat();
  return [0, 1, 0, 1].map((axis, i) =>
    points.reduce((a, p) => (i < 2 ? Math.min : Math.max)(a, p[axis]), points[0][axis]),
  );
};

/** Marks the cells of a grid whose middles are inside the rings. */
function fill(mask, rings, { left, top, cell, columns, rows }) {
  for (let row = 0; row < rows; row++) {
    const y = top + (row + 0.5) * cell;
    const crossings = [];
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i++) {
        const [ax, ay] = ring[i];
        const [bx, by] = ring[(i + 1) % ring.length];
        if (ay > y !== by > y) crossings.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const from = Math.max(0, Math.ceil((crossings[i] - left) / cell - 0.5));
      const to = Math.min(columns, Math.ceil((crossings[i + 1] - left) / cell - 0.5));
      if (to > from) mask.fill(1, row * columns + from, row * columns + to);
    }
  }
}

/**
 * South of this is hills and farms, below the city view: Usme and Ciudad
 * Bolívar are labelled where people live.
 */
const SOUTH = 4.48;
/** Cells along the longer side. */
const CELLS = 300;
/** A label is about this many times wider than tall. */
const WIDE = 1.6;

function centre(zone, barrios) {
  const rings = ringsOf(zone);
  const [left, top, right, bottom] = boxOf(rings);
  const cell = Math.max(right - left, bottom - top) / CELLS;
  const columns = Math.ceil((right - left) / cell);
  const rows = Math.ceil((bottom - top) / cell);
  const grid = { left, top, cell, columns, rows };
  const own = new Uint8Array(columns * rows);
  fill(own, rings, grid);
  const built = new Uint8Array(columns * rows);
  for (const barrio of barrios) fill(built, barrio, grid);
  const [, south] = mercator([0, SOUTH]);
  const mask = own.map(
    (inside, i) => inside && built[i] && top + (Math.floor(i / columns) + 0.5) * cell < south,
  );

  // Cells inside every prefix rectangle, to count those of any rectangle at once.
  const sums = new Int32Array((columns + 1) * (rows + 1));
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const at = (r, c) => r * (columns + 1) + c;
      sums[at(row + 1, column + 1)] =
        mask[row * columns + column] +
        sums[at(row, column + 1)] +
        sums[at(row + 1, column)] -
        sums[at(row, column)];
    }
  }
  const count = (l, t, r, b) =>
    sums[b * (columns + 1) + r] -
    sums[t * (columns + 1) + r] -
    sums[b * (columns + 1) + l] +
    sums[t * (columns + 1) + l];
  /** Nearly all of it: streets and parks between barrios leave pinholes. */
  const fits = (column, row, half) => {
    const wide = Math.round(half * WIDE);
    const [l, t, r, b] = [column - wide, row - half, column + wide + 1, row + half + 1];
    if (l < 0 || t < 0 || r > columns || b > rows) return false;
    return count(l, t, r, b) >= 0.94 * (r - l) * (b - t);
  };

  let best = 0;
  let found = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      while (fits(column, row, best + 1)) [best, found] = [best + 1, []];
      if (fits(column, row, best)) found.push([column, row]);
    }
  }
  // Among equally roomy places, the one nearest their middle.
  const mean = (i) => found.reduce((sum, p) => sum + p[i], 0) / found.length;
  const [cx, cy] = [mean(0), mean(1)];
  const [column, row] = found.reduce((a, b) =>
    Math.hypot(b[0] - cx, b[1] - cy) < Math.hypot(a[0] - cx, a[1] - cy) ? b : a,
  );
  return degrees([left + (column + 0.5) * cell, top + (row + 0.5) * cell]);
}

const barrios = read('barrios').features.map(ringsOf);
const lines = read('localidades')
  .features.filter((zone) => zone.properties.code !== '20') // Sumapaz, outside the city
  .sort((a, b) => a.properties.code.localeCompare(b.properties.code))
  .map((zone) => {
    const [longitude, latitude] = centre(zone, barrios);
    const { code, name } = zone.properties;
    return `  '${code}': [${longitude.toFixed(4)}, ${latitude.toFixed(4)}], // ${name}`;
  });

process.stdout
  .write(`/** Made by scripts/label-centres.mjs: longitude and latitude by localidad code. */
export const CENTRES: Readonly<Record<string, readonly [number, number]>> = {
${lines.join('\n')}
};
`);
