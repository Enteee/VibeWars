import type { Segment } from "./geometry.js";
import type { Vec2 } from "./vec2.js";

/**
 * A broadphase for a long list of segments (#4303): a roughened map edge,
 * its water and zones give a layer hundreds of sides, and every body's
 * collision and every sight line and shot would test them all each tick.
 * `indexSegments` files a list into a uniform grid once, when the walls
 * change; the queries then hand back only the sides a box or a line could
 * touch, always a superset, so a result never differs from the full scan.
 */

/** World units per cell: a few bodies across. */
const CELL = 64;
/** How far past its box a side or a query reaches, so a touch on a cell's border is never missed. */
const PAD = 1;
/** Shorter lists are scanned whole: a grid would not pay for itself. */
const MIN_INDEXED = 48;

interface SegmentGrid {
  readonly segments: readonly Segment[];
  readonly left: number;
  readonly top: number;
  readonly columns: number;
  readonly rows: number;
  /** Per cell, row-major, the indices of the sides that reach it, ascending. */
  readonly cells: readonly (readonly number[])[];
  /** When each side was last gathered, so a query lists it once. */
  readonly seen: Uint32Array;
  stamp: number;
}

const grids = new WeakMap<readonly Segment[], SegmentGrid>();

/** Files `segments` into a grid for the queries below, if it is long enough to pay; returns it. */
export function indexSegments<T extends readonly Segment[]>(segments: T): T {
  if (segments.length < MIN_INDEXED || grids.has(segments)) {
    return segments;
  }
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { a, b } of segments) {
    left = Math.min(left, a.x, b.x);
    top = Math.min(top, a.y, b.y);
    right = Math.max(right, a.x, b.x);
    bottom = Math.max(bottom, a.y, b.y);
  }
  left -= PAD;
  top -= PAD;
  const columns = Math.floor((right + PAD - left) / CELL) + 1;
  const rows = Math.floor((bottom + PAD - top) / CELL) + 1;
  const cells: number[][] = Array.from({ length: columns * rows }, () => []);
  segments.forEach(({ a, b }, index) => {
    const [c0, c1] = span(
      Math.min(a.x, b.x) - PAD - left,
      Math.max(a.x, b.x) + PAD - left,
      columns,
    );
    const [r0, r1] = span(Math.min(a.y, b.y) - PAD - top, Math.max(a.y, b.y) + PAD - top, rows);
    for (let row = r0; row <= r1; row++) {
      for (let column = c0; column <= c1; column++) {
        cells[row * columns + column]?.push(index);
      }
    }
  });
  grids.set(segments, {
    segments,
    left,
    top,
    columns,
    rows,
    cells,
    seen: new Uint32Array(segments.length),
    stamp: 0,
  });
  return segments;
}

/** The cells from `low` to `high` (grid units from its origin), clamped to `count`. */
function span(low: number, high: number, count: number): readonly [number, number] {
  return [
    Math.max(0, Math.min(count - 1, Math.floor(low / CELL))),
    Math.max(0, Math.min(count - 1, Math.floor(high / CELL))),
  ];
}

/** Starts a query: a fresh stamp, so `gather` lists each side once. */
function begin(grid: SegmentGrid): number {
  grid.stamp += 1;
  if (grid.stamp === 0xffffffff) {
    grid.seen.fill(0);
    grid.stamp = 1;
  }
  return grid.stamp;
}

function gather(grid: SegmentGrid, row: number, c0: number, c1: number, into: number[]): void {
  const { seen, stamp, columns, cells } = grid;
  for (let column = c0; column <= c1; column++) {
    for (const index of cells[row * columns + column] ?? []) {
      if (seen[index] !== stamp) {
        seen[index] = stamp;
        into.push(index);
      }
    }
  }
}

/**
 * The sides of `segments` that could touch the box from `low` to `high`,
 * in their order in the list: `segments` itself when it is not indexed.
 */
export function segmentsInBox(
  segments: readonly Segment[],
  low: Vec2,
  high: Vec2,
): readonly Segment[] {
  const grid = grids.get(segments);
  if (grid === undefined) {
    return segments;
  }
  begin(grid);
  const [c0, c1] = span(low.x - PAD - grid.left, high.x + PAD - grid.left, grid.columns);
  const [r0, r1] = span(low.y - PAD - grid.top, high.y + PAD - grid.top, grid.rows);
  const found: number[] = [];
  for (let row = r0; row <= r1; row++) {
    gather(grid, row, c0, c1, found);
  }
  return found.sort((x, y) => x - y).flatMap((index) => segments[index] ?? []);
}

/**
 * The sides of `segments` that could touch the line `from -> to`, in no
 * set order: `segments` itself when it is not indexed. Column by column
 * of the grid, the rows the line crosses in that column.
 */
export function segmentsAlong(
  segments: readonly Segment[],
  from: Vec2,
  to: Vec2,
): readonly Segment[] {
  const grid = grids.get(segments);
  if (grid === undefined) {
    return segments;
  }
  begin(grid);
  const found: number[] = [];
  const [x0, x1] = [Math.min(from.x, to.x), Math.max(from.x, to.x)];
  const [c0, c1] = span(x0 - PAD - grid.left, x1 + PAD - grid.left, grid.columns);
  const dx = to.x - from.x;
  const yAt = (x: number): number => from.y + ((to.y - from.y) * (x - from.x)) / dx;
  for (let column = c0; column <= c1; column++) {
    // The part of the line in this column, padded.
    const stripLeft = Math.max(x0, grid.left + column * CELL) - PAD;
    const stripRight = Math.min(x1, grid.left + (column + 1) * CELL) + PAD;
    let [y0, y1] = [Math.min(from.y, to.y), Math.max(from.y, to.y)];
    if (Math.abs(dx) > 1e-9) {
      const [ya, yb] = [yAt(Math.max(x0, stripLeft)), yAt(Math.min(x1, stripRight))];
      y0 = Math.max(y0, Math.min(ya, yb));
      y1 = Math.min(y1, Math.max(ya, yb));
    }
    const [r0, r1] = span(y0 - PAD - grid.top, y1 + PAD - grid.top, grid.rows);
    for (let row = r0; row <= r1; row++) {
      gather(grid, row, column, column, found);
    }
  }
  return found.flatMap((index) => segments[index] ?? []);
}
