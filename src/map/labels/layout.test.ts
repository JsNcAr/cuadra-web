/**
 * The exit rules of labels and cards, checked on the real outlines of the city
 * (the prototype's map data, in its own flat units) at the required widths.
 */
import source from '../../../docs/prototype/map-data.js?raw';
import { overlaps, Shape, type Box, type Point } from './geometry';
import { Layout, pillWidth, type Area, type LabelLevel, type View } from './layout';
import { nameLayouts } from './names';

interface Zone {
  code: string;
  name: string;
  rings: Point[][];
}
const map = JSON.parse(source.slice(source.indexOf('{'), source.lastIndexOf('}') + 1)) as Record<
  'zone' | 'barrio',
  Zone[]
>;

const areasOf = (zones: Zone[]): Area[] =>
  zones.map((zone, i) => ({
    shape: new Shape(zone.code, zone.rings),
    names: nameLayouts(zone.name),
    count: String(((i * 397) % 4000) + 1),
    price: i % 7 === 3 ? null : '≈ $2,4 M',
    homes: ((i * 397) % 4000) + 1,
  }));
const localidades = areasOf(map.zone);
const barrios = areasOf(map.barrio);
const measure = (text: string, size: number) => text.length * size * 0.6;

const points = localidades.flatMap((a) => a.shape.rings.flat());
const [minX, maxX] = [Math.min(...points.map((p) => p[0])), Math.max(...points.map((p) => p[0]))];
const [minY, maxY] = [Math.min(...points.map((p) => p[1])), Math.max(...points.map((p) => p[1]))];

/** A camera `zoom` times the city view, centred at a fraction of the city. */
function camera(width: number, height: number, zoom: number, cx = 0.5, cy = 0.5): View {
  const scale = ((height - 96) / (maxY - minY)) * zoom;
  return {
    width,
    height,
    scale,
    x: width / 2 - (minX + (maxX - minX) * cx) * scale,
    y: height / 2 - (minY + (maxY - minY) * cy) * scale,
  };
}

const controls = ({ width, height }: View): Box[] => [
  [12, 12, 130, 50],
  [width - 210, 12, width - 12, 110],
  [12, height - 72, 760, height - 12],
  [width - 45, height - 195, width - 10, height - 45],
];

/** Does any edge of the city pass through the box, or is its middle inside the city? */
function touchesCity([left, top, right, bottom]: Box, view: View): boolean {
  const corners: Point[] = [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ];
  const crosses = (a: Point, b: Point, c: Point, d: Point) => {
    const side = (p: Point, q: Point, r: Point) =>
      Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  };
  return localidades.some(({ shape }) =>
    shape.rings.some((ring) => {
      const onScreen = ring.map(
        ([x, y]) => [x * view.scale + view.x, y * view.scale + view.y] as Point,
      );
      return (
        onScreen.some((p) => p[0] > left && p[0] < right && p[1] > top && p[1] < bottom) ||
        onScreen.some((p, i) =>
          corners.some((c, j) =>
            crosses(p, onScreen[(i + 1) % onScreen.length] ?? p, c, corners[(j + 1) % 4] ?? c),
          ),
        ) ||
        shape.contains(((left + right) / 2 - view.x) / view.scale, (top - view.y) / view.scale)
      );
    }),
  );
}

function broken(level: LabelLevel, areas: Area[], layout: Layout, view: View): string[] {
  const panels = controls(view);
  const { labels, cards } = layout.run(level, areas, view, panels);
  const problems: string[] = [];
  const boxes = [...labels, ...cards];
  boxes.forEach((a, i) => {
    for (const b of boxes.slice(i + 1)) {
      if (overlaps(a.box, b.box)) problems.push(`${a.code} covers ${b.code}`);
    }
    if (panels.some((p) => overlaps(a.box, p))) problems.push(`${a.code} is under a control`);
  });
  for (const label of labels) {
    // The count, the last line, is on its own area.
    const count = label.lines.at(-1);
    const shape = areas.find((a) => a.shape.code === label.code)?.shape;
    const x = (label.box[0] + label.box[2]) / 2;
    const y = label.box[3] - (label.size + 4) / 2 - 1;
    // On localidades the whole pill; small barrios are narrower than it.
    const half =
      level === 'localidad' ? pillWidth(count?.text ?? '', label.size, measure) / 2 - 4 : 0;
    for (const at of [x - half, x, x + half]) {
      if (!shape?.contains((at - view.x) / view.scale, (y - view.y) / view.scale)) {
        problems.push(`the count of ${label.code} is off its area`);
        break;
      }
    }
  }
  for (const card of cards) {
    if (touchesCity(card.box, view)) problems.push(`card ${card.code} covers the city`);
  }
  return problems.map((p) => `${level} ${view.width}: ${p}`);
}

const SIZES: [number, number][] = [
  [1280, 670],
  [1440, 850],
  [1920, 1030],
  [2560, 1390],
];

it.each(SIZES)('breaks no rule at %i px while zooming and moving', (width, height) => {
  const layout = new Layout(measure);
  const problems: string[] = [];
  // Small steps, as frames of a zoom and of a drag, so kept places are tried too.
  for (let zoom = 1; zoom < 3; zoom *= 1.05) {
    problems.push(...broken('localidad', localidades, layout, camera(width, height, zoom)));
  }
  for (let t = 0; t <= 1; t += 0.05) {
    const view = camera(width, height, 1.6, 0.2 + t * 0.6, 0.3 + t * 0.4);
    problems.push(...broken('localidad', localidades, layout, view));
  }
  for (const zoom of [3, 4, 6, 8.9]) {
    problems.push(...broken('barrio', barrios, layout, camera(width, height, zoom, 0.6, 0.4)));
  }
  for (const zoom of [9, 16, 40]) {
    problems.push(...broken('homes', barrios, layout, camera(width, height, zoom, 0.6, 0.4)));
  }
  expect(problems.slice(0, 10)).toEqual([]);
});

it.each(SIZES)('names nearly every localidad in the city view at %i px', (width, height) => {
  const { labels, cards } = new Layout(measure).run(
    'localidad',
    localidades,
    camera(width, height, 1),
    controls(camera(width, height, 1)),
  );
  const named = new Set([
    ...labels.filter((l) => l.lines.some((line) => line.kind === 'name')).map((l) => l.code),
    ...cards.map((c) => c.code),
  ]);
  expect(named.size).toBeGreaterThanOrEqual(localidades.length - 1);
});

it('has no cards on a narrow screen', () => {
  const view = camera(390, 700, 1);
  expect(new Layout(measure).run('localidad', localidades, view, []).cards).toEqual([]);
});

it('keeps a grey name on the barrio that fills the screen', () => {
  const big = barrios.reduce((a, b) =>
    b.shape.box[2] - b.shape.box[0] > a.shape.box[2] - a.shape.box[0] ? b : a,
  );
  const inside = big.shape.anchors[0];
  if (!inside) throw new Error('empty barrio');
  const scale = 3000 / (big.shape.box[2] - big.shape.box[0]);
  const view = {
    width: 1280,
    height: 670,
    scale,
    x: 640 - inside.x * scale,
    y: 335 - inside.y * scale,
  };
  const { labels } = new Layout(measure).run('homes', barrios, view, []);
  const own = labels.find((l) => l.code === big.shape.code);
  expect(own?.lines[0]?.kind).toBe('grey');
});

it('masks holes and tells inside from outside', () => {
  const square = (from: number, to: number): Point[] => [
    [from, from],
    [to, from],
    [to, to],
    [from, to],
  ];
  const ring = new Shape('a', [square(0, 12), square(4, 8)]);
  expect([ring.contains(2, 2), ring.contains(6, 6), ring.contains(20, 2)]).toEqual([
    true,
    false,
    false,
  ]);
  expect(ring.anchors.every((a) => ring.contains(a.x, a.y))).toBe(true);
});

it('puts a label at the centre given for its area, not where there is most room', () => {
  // A long area: the roomiest part is anywhere along it, the centre near one end.
  const shape = new Shape('a', [
    [
      [0, 0],
      [800, 0],
      [800, 200],
      [0, 200],
    ],
  ]);
  const area = { shape, names: [['Nombre']], count: '12', price: null, homes: 12 };
  const view = { width: 1000, height: 400, scale: 1, x: 100, y: 100 };
  const { labels } = new Layout(measure).run(
    'localidad',
    [{ ...area, centre: [650, 80] }],
    view,
    [],
  );
  const [left, top, right, bottom] = labels[0]?.box ?? [0, 0, 0, 0];
  expect([(left + right) / 2, (top + bottom) / 2]).toEqual([750, 180]);
});
