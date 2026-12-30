/**
 * Area shapes in Web Mercator units (0 to 1), with a coarse mask of each so that
 * "is this point inside" costs one lookup while the map moves.
 */
export type Point = readonly [x: number, y: number];
export type Box = readonly [left: number, top: number, right: number, bottom: number];

interface Cell {
  column: number;
  row: number;
}

export interface Anchor {
  x: number;
  y: number;
  /** Distance to the edge of the area. */
  room: number;
}

export function mercator(longitude: number, latitude: number): Point {
  const sine = Math.sin((latitude * Math.PI) / 180);
  return [(longitude + 180) / 360, 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)];
}

export const overlaps = (a: Box, b: Box) =>
  a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** Cells along each side of a mask. */
const CELLS = 48;
/** Anchors kept for placing labels, spread over the area. */
const SPREAD = 80;

export class Shape {
  readonly box: Box;
  private grid: { mask: Uint8Array; anchors: (Anchor & Cell)[] } | null = null;
  private few: Anchor[] | null = null;

  readonly code: string;
  readonly rings: Point[][];

  constructor(code: string, rings: Point[][]) {
    this.code = code;
    this.rings = rings;
    const xs = rings.flatMap((ring) => ring.map((p) => p[0]));
    const ys = rings.flatMap((ring) => ring.map((p) => p[1]));
    const extent = (values: number[], pick: (a: number, b: number) => number) =>
      values.reduce((a, b) => pick(a, b), values[0] ?? 0);
    this.box = [
      extent(xs, Math.min),
      extent(ys, Math.min),
      extent(xs, Math.max),
      extent(ys, Math.max),
    ];
  }

  contains(x: number, y: number): boolean {
    const [left, top, right, bottom] = this.box;
    if (x < left || x >= right || y < top || y >= bottom) return false;
    const column = Math.floor(((x - left) / (right - left)) * CELLS);
    const row = Math.floor(((y - top) / (bottom - top)) * CELLS);
    return this.build().mask[row * CELLS + column] === 1;
  }

  /** Every inside cell, the roomiest first. */
  get anchors(): Anchor[] {
    return this.build().anchors;
  }

  /** A few anchors, roomiest first and apart from each other. */
  get spread(): Anchor[] {
    if (this.few) return this.few;
    const kept: (Anchor & Cell)[] = [];
    for (const anchor of this.build().anchors) {
      if (kept.length >= SPREAD) break;
      const near = kept.some(
        (k) => Math.abs(k.column - anchor.column) < 3 && Math.abs(k.row - anchor.row) < 3,
      );
      if (!near) kept.push(anchor);
    }
    this.few = kept;
    return kept;
  }

  /** Made on first use: most barrios are never on screen close enough to need it. */
  private build() {
    if (this.grid) return this.grid;
    const [left, top, right, bottom] = this.box;
    const width = (right - left) / CELLS;
    const height = (bottom - top) / CELLS;
    const mask = new Uint8Array(CELLS * CELLS);
    // One scan line per row: inside is between each odd and even crossing.
    for (let row = 0; row < CELLS; row++) {
      const y = top + (row + 0.5) * height;
      const crossings: number[] = [];
      for (const ring of this.rings) {
        ring.forEach(([ax, ay], i) => {
          const [bx, by] = ring[(i + 1) % ring.length] ?? [ax, ay];
          if (ay > y !== by > y) crossings.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
        });
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        const from = Math.max(0, Math.ceil(((crossings[i] ?? 0) - left) / width - 0.5));
        const to = Math.min(CELLS, Math.ceil(((crossings[i + 1] ?? 0) - left) / width - 0.5));
        mask.fill(1, row * CELLS + from, row * CELLS + Math.max(from, to));
      }
    }

    // Cells to the nearest outside one, in two passes.
    const distance = new Float32Array(mask.length);
    const at = (column: number, row: number) =>
      column < 0 || row < 0 || column >= CELLS || row >= CELLS
        ? 0
        : (distance[row * CELLS + column] ?? 0);
    for (const step of [1, -1]) {
      for (let n = 0; n < mask.length; n++) {
        const i = step === 1 ? n : mask.length - 1 - n;
        if (!mask[i]) continue;
        const column = i % CELLS;
        const row = Math.floor(i / CELLS);
        const found = 1 + Math.min(at(column - step, row), at(column, row - step));
        distance[i] = step === 1 ? found : Math.min(distance[i] ?? 0, found);
      }
    }

    const anchors: (Anchor & Cell)[] = [];
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      const column = i % CELLS;
      const row = Math.floor(i / CELLS);
      anchors.push({
        column,
        row,
        x: left + (column + 0.5) * width,
        y: top + (row + 0.5) * height,
        room: (distance[i] ?? 0) * Math.min(width, height),
      });
    }
    anchors.sort((a, b) => b.room - a.room);

    this.grid = { mask, anchors };
    return this.grid;
  }
}
