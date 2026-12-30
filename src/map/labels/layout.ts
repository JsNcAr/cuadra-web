/**
 * Where labels and cards go for one view (docs/UX.md, "Labels" and "Cards").
 * Pure: the map gives it the camera, it gives back screen positions.
 */
import { overlaps, type Box, type Point, type Shape } from './geometry';

export type LabelLevel = 'localidad' | 'barrio' | 'homes';

export interface Area {
  shape: Shape;
  /** The name whole, then shorter or broken in lines, in order of preference. */
  names: string[][];
  count: string;
  price: string | null;
  homes: number;
  /** Where the label should stand, in mercator units. */
  centre?: Point | undefined;
}

export interface View {
  width: number;
  height: number;
  /** Pixels per mercator unit, and the screen position of mercator 0, 0. */
  scale: number;
  x: number;
  y: number;
}

export type Measure = (text: string, size: number) => number;

export interface Line {
  kind: 'name' | 'price' | 'count' | 'grey';
  text: string;
}

export interface Label {
  code: string;
  size: number;
  lines: Line[];
  box: Box;
}

export interface Card {
  code: string;
  box: Box;
  /** The arrow: from the count on the area to the card's edge. */
  arrow: [number, number][];
}

/** Sizes the stylesheet follows (.label in global.css). */
export const lineHeight = (line: Line, size: number) => size + (line.kind === 'count' ? 6 : 2);
export const pillWidth = (text: string, size: number, measure: Measure) =>
  Math.max(size * 2, measure(text, size) + size * 0.8);
export const CARD = { width: 168, height: 46 };

const GAP = 8;
/** How far a card stands from the city. */
const AWAY = 28;
/** Below this width there are no cards; a tap shows the figures. */
const CARDS_FROM = 800;
/** Text sizes to try, with and without the price. */
const TIERS: [size: number, price: boolean][] = [
  [12, true],
  [10.5, true],
  [12, false],
  [10.5, false],
  [9.5, false],
];
/** How much of a localidad's label must be on it: nearly all, or else most, or at least over half. */
const INSIDE = [0.9, 0.7, 0.55] as const;
/** Small steps around the centre, in pixels, nearest first. */
const NUDGES: Point[] = [0, 8, 16, 24]
  .flatMap((x) =>
    [0, 8, 16].flatMap((y) => [-1, 1].flatMap((i) => [-1, 1].map((j) => [i * x, j * y] as const))),
  )
  .filter((p, i, all) => all.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i)
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));

function sizeOf(lines: Line[], size: number, measure: Measure): [number, number] {
  const widths = lines.map((l) =>
    l.kind === 'count' ? pillWidth(l.text, size, measure) : measure(l.text, size) + 4,
  );
  return [Math.max(...widths), lines.reduce((sum, l) => sum + lineHeight(l, size), 0)];
}

const centred = (x: number, y: number, [w, h]: [number, number]): Box => [
  x - w / 2,
  y - h / 2,
  x + w / 2,
  y + h / 2,
];

interface Spot {
  x: number;
  y: number;
  box: Box;
  /** The anchor in mercator units, to keep for the next view. */
  anchor: { x: number; y: number; room: number };
}

/**
 * The first of the anchors where these lines fit: the count on its own area,
 * at least `inside` of the whole too, on screen and touching nothing placed before.
 */
function seat(
  area: Area,
  lines: Line[],
  size: number,
  anchors: Area['shape']['anchors'],
  inside: number,
  view: View,
  taken: Box[],
  measure: Measure,
): Spot | null {
  const box = sizeOf(lines, size, measure);
  const [w, h] = box;
  const pill = pillWidth(area.count, size, measure);
  const own = (x: number, y: number) =>
    area.shape.contains((x - view.x) / view.scale, (y - view.y) / view.scale);

  for (const anchor of anchors) {
    const x = anchor.x * view.scale + view.x;
    const y = anchor.y * view.scale + view.y;
    const found = centred(x, y, box);
    if (found[0] < 2 || found[1] < 2 || found[2] > view.width - 2 || found[3] > view.height - 2) {
      continue;
    }
    // The count is the last line.
    const countY = found[3] - (size + 4) / 2 - 1;
    if (!own(x, countY) || !own(x - pill / 2 + 4, countY) || !own(x + pill / 2 - 4, countY))
      continue;
    if (taken.some((other) => overlaps(found, other))) continue;
    let within = 0;
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 4; j++) {
        if (own(found[0] + (w * (i + 0.5)) / 5, found[1] + (h * (j + 0.5)) / 4)) within++;
      }
    }
    if (within / 20 >= inside) return { x, y, box: found, anchor };
  }
  return null;
}

/** Keeps each label where it was, from one view to the next, while it fits. */
export class Layout {
  private kept = new Map<string, Area['shape']['anchors'][number]>();

  private readonly measure: Measure;

  constructor(measure: Measure) {
    this.measure = measure;
  }

  reset(): void {
    this.kept.clear();
  }

  /** `controls` are the boxes of panels and buttons over the map. */
  run(
    level: LabelLevel,
    areas: Area[],
    view: View,
    controls: Box[],
  ): { labels: Label[]; cards: Card[] } {
    const screen: Box = [0, 0, view.width, view.height];
    const seen = areas.filter((area) => {
      const [left, top, right, bottom] = area.shape.box;
      return (
        area.homes > 0 &&
        overlaps(screen, [
          left * view.scale + view.x,
          top * view.scale + view.y,
          right * view.scale + view.x,
          bottom * view.scale + view.y,
        ])
      );
    });
    if (level === 'localidad') return this.localidades(seen, areas, view, controls);
    return { labels: this.barrios(level, seen, view, controls), cards: [] };
  }

  private onScreen(anchor: { x: number; y: number }, view: View): boolean {
    const x = anchor.x * view.scale + view.x;
    const y = anchor.y * view.scale + view.y;
    return x > 8 && y > 8 && x < view.width - 8 && y < view.height - 8;
  }

  private localidades(seen: Area[], all: Area[], view: View, controls: Box[]) {
    const labels: Label[] = [];
    const crowded: { area: Area; x: number; y: number }[] = [];
    const taken = [...controls];
    const size = (a: Area) => (a.shape.box[2] - a.shape.box[0]) * (a.shape.box[3] - a.shape.box[1]);

    // Smallest first: they have the fewest places to go.
    for (const area of [...seen].sort((a, b) => size(a) - size(b))) {
      const anchors = area.shape.spread.filter((a) => this.onScreen(a, view));
      if (!anchors.length) continue;
      const count: Line = { kind: 'count', text: area.count };
      const old = this.kept.get(area.shape.code);
      const found = this.named(area, anchors, old, view, taken);
      if (found) {
        labels.push(found.label);
        taken.push(found.label.box);
        this.kept.set(area.shape.code, found.anchor);
        continue;
      }
      // No room for the name: the count stays on the area, and a card may name it.
      const spot = seat(area, [count], 10.5, anchors, INSIDE[1], view, taken, this.measure);
      if (spot) {
        labels.push({ code: area.shape.code, size: 10.5, lines: [count], box: spot.box });
        taken.push(spot.box);
      }
      // Only for an area that is really in view.
      if (anchors.length * 3 >= area.shape.spread.length) {
        const first = anchors[0];
        if (!first) continue;
        const x = spot?.x ?? first.x * view.scale + view.x;
        const y = spot?.y ?? first.y * view.scale + view.y;
        crowded.push({ area, x, y });
      }
    }

    const cards = view.width >= CARDS_FROM ? placeCards(crowded, all, view, taken) : [];
    return { labels, cards };
  }

  /**
   * A label that is on its area comes before a fuller one that spills over, and
   * one in the middle before one off to a side.
   */
  private named(
    area: Area,
    anchors: Area['shape']['anchors'],
    old: Area['shape']['anchors'][number] | undefined,
    view: View,
    taken: Box[],
  ) {
    const { centre } = area;
    const middle =
      centre && this.onScreen({ x: centre[0], y: centre[1] }, view)
        ? NUDGES.map(([dx, dy]) => ({
            x: centre[0] + dx / view.scale,
            y: centre[1] + dy / view.scale,
            room: 0,
          }))
        : [];
    // Elsewhere: where it was, so that it does not jump about, then the roomiest.
    const elsewhere = old ? [old, ...anchors] : anchors;

    for (const inside of INSIDE) {
      for (const spots of [middle, elsewhere]) {
        for (const [size, withPrice] of TIERS) {
          if (withPrice && !area.price) continue;
          for (const name of area.names) {
            const lines: Line[] = name.map((text) => ({ kind: 'name', text }));
            if (withPrice && area.price) lines.push({ kind: 'price', text: area.price });
            lines.push({ kind: 'count', text: area.count });
            const spot = seat(area, lines, size, spots, inside, view, taken, this.measure);
            if (spot) {
              return {
                label: { code: area.shape.code, size, lines, box: spot.box },
                anchor: spot.anchor,
              };
            }
          }
        }
      }
    }
    return null;
  }

  /**
   * Barrios get what fits of name, price and count. Close up, where homes will
   * be drawn, the name stays in grey however far in one goes.
   */
  private barrios(level: LabelLevel, seen: Area[], view: View, controls: Box[]): Label[] {
    const labels: Label[] = [];
    const taken = [...controls];
    for (const area of [...seen].sort((a, b) => b.homes - a.homes)) {
      const anchor = area.shape.anchors.find((a) => this.onScreen(a, view));
      if (!anchor) continue;
      const x = anchor.x * view.scale + view.x;
      const y = anchor.y * view.scale + view.y;
      const [left, top, right, bottom] = area.shape.box;
      // The part of the barrio that is on screen.
      const width =
        Math.min(view.width, right * view.scale + view.x) - Math.max(0, left * view.scale + view.x);
      const height =
        Math.min(view.height, bottom * view.scale + view.y) -
        Math.max(0, top * view.scale + view.y);

      const count: Line = { kind: 'count', text: area.count };
      const name: Line = { kind: 'name', text: area.names[0]?.join(' ') ?? '' };
      const price: Line[] = area.price ? [{ kind: 'price', text: area.price }] : [];
      const choices: Line[][] =
        level === 'homes'
          ? [[{ kind: 'grey', text: name.text.toUpperCase() }, count], [count]]
          : [[name, ...price, count], [...price, count], [count]];

      for (const lines of choices) {
        const size = 12;
        const box = sizeOf(lines, size, this.measure);
        const fits =
          lines.length > 1
            ? box[0] <= width * 0.95 && box[1] <= height * 0.95
            : box[0] <= width * 0.7 && box[1] <= height * 0.5;
        if (!fits) continue;
        // Centred on the anchor, or else raised so that the count, the last line, is on it.
        const rise = (box[1] - (size + 6)) / 2;
        const found = [centred(x, y, box), centred(x, y - rise, box)].find(
          (at) =>
            area.shape.contains(
              (x - view.x) / view.scale,
              (at[3] - (size + 6) / 2 - view.y) / view.scale,
            ) && !taken.some((other) => overlaps(at, other)),
        );
        if (!found) continue;
        labels.push({ code: area.shape.code, size, lines, box: found });
        taken.push(found);
        break;
      }
    }
    return labels;
  }
}

/** Left and right ends of the city between two screen heights. */
function cityBetween(areas: Area[], view: View, top: number, bottom: number): [number, number] {
  const from = (top - view.y) / view.scale;
  const to = (bottom - view.y) / view.scale;
  let left = Infinity;
  let right = -Infinity;
  for (const { shape } of areas) {
    if (shape.box[3] < from || shape.box[1] > to) continue;
    for (const ring of shape.rings) {
      for (let i = 0; i < ring.length; i++) {
        const [ax, ay] = ring[i] ?? [0, 0];
        const [bx, by] = ring[(i + 1) % ring.length] ?? [0, 0];
        if ((ay < from && by < from) || (ay > to && by > to)) continue;
        // The part of this edge that lies in the band.
        for (const limit of [Math.max(from, Math.min(ay, by)), Math.min(to, Math.max(ay, by))]) {
          const ends = ay === by ? [ax, bx] : [ax + ((limit - ay) / (by - ay)) * (bx - ax)];
          for (const x of ends) {
            left = Math.min(left, x);
            right = Math.max(right, x);
          }
        }
      }
    }
  }
  return [left * view.scale + view.x, right * view.scale + view.x];
}

/**
 * Cards in a column beside the city, on the side nearer their area if there is
 * room there, else on the other. A card never covers the city or a control.
 */
function placeCards(
  wanted: { area: Area; x: number; y: number }[],
  city: Area[],
  view: View,
  taken: Box[],
): Card[] {
  if (!wanted.length) return [];
  const { width: w, height: h } = CARD;

  const column = (items: typeof wanted, side: -1 | 1, used: Box[]): Card[] | null => {
    if (!items.length) return [];
    const sorted = [...items].sort((a, b) => a.y - b.y);
    const edge = side < 0 ? GAP : view.width - w - GAP;
    let ceiling = GAP;
    let floor = view.height - GAP;
    for (const box of used) {
      if (side < 0 ? box[0] >= edge + w : box[2] <= edge) continue;
      if (box[1] + box[3] < view.height) ceiling = Math.max(ceiling, box[3] + GAP);
      else floor = Math.min(floor, box[1] - GAP);
    }
    const step = h + GAP;
    if (sorted.length * step - GAP > floor - ceiling) return null;
    const tops = sorted.map((item) => item.y - h / 2);
    tops.forEach((top, i) => {
      tops[i] = Math.max(top, i ? (tops[i - 1] ?? 0) + step : ceiling);
    });
    for (let i = tops.length - 1; i >= 0; i--) {
      tops[i] = Math.min(tops[i] ?? 0, i < tops.length - 1 ? (tops[i + 1] ?? 0) - step : floor - h);
    }

    const [left, right] = cityBetween(city, view, (tops[0] ?? 0) - 6, (tops.at(-1) ?? 0) + h + 6);
    let x =
      side < 0 ? Math.min(left - AWAY - w, view.width - w - GAP) : Math.max(right + AWAY, GAP);
    if (!Number.isFinite(x)) x = edge;
    if (x < GAP || x + w > view.width - GAP) return null;

    const cards: Card[] = [];
    for (const [i, item] of sorted.entries()) {
      const top = tops[i] ?? 0;
      const box: Box = [x, top, x + w, top + h];
      if (used.some((other) => overlaps(box, other))) return null;
      const near = side < 0 ? x + w : x;
      cards.push({
        code: item.area.shape.code,
        box,
        arrow: [
          [item.x, item.y],
          [near - side * 14, top + h / 2],
          [near, top + h / 2],
        ],
      });
    }
    return cards;
  };

  const byX = [...wanted].sort((a, b) => a.x - b.x);
  const half = Math.floor(byX.length / 2);
  let left = column(byX.slice(0, half), -1, taken);
  let right = column(byX.slice(half), 1, taken);
  // One side has no room: try all of them on the other.
  if (!left) right = column(byX, 1, taken) ?? right;
  else if (!right) left = column(byX, -1, taken) ?? left;
  return [...(left ?? []), ...(right ?? [])];
}
