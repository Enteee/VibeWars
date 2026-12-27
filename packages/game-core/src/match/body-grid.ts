import type { Vec2 } from "../vec2.js";

/**
 * A broadphase for body collision (#5245): every mover tested every
 * living body on every push-out pass, so an 8v8 with minions and spirits
 * spent a fifth of its step on pairs metres apart. A `BodyGrid` files each
 * body in a uniform cell by where it stands and hands back only those a
 * box could hold, always a superset, in the order they were filed: the
 * pushes are applied one body at a time, so the order is the result.
 */

/** World units per cell: a few bodies across, as the segment grid. */
const CELL = 64;

interface Filed<T> {
  readonly item: T;
  /** When it was filed: the order `near` hands it back in. */
  readonly order: number;
  cell: number;
}

/** A cell's key from its column and row; ±32k cells is far past any map. */
function cellKey(column: number, row: number): number {
  return (column + 0x8000) * 0x10000 + (row + 0x8000);
}

function cellOf(at: Vec2): number {
  return cellKey(Math.floor(at.x / CELL), Math.floor(at.y / CELL));
}

export class BodyGrid<T> {
  readonly #cells = new Map<number, Filed<T>[]>();
  readonly #filed = new Map<T, Filed<T>>();
  /** `near`'s finds before they are sorted, kept so a call allocates none (#5795). */
  readonly #scratch: Filed<T>[] = [];
  #next = 0;

  /** Files `item` at `at`, after everything filed before it. */
  insert(item: T, at: Vec2): void {
    const filed: Filed<T> = { item, order: this.#next, cell: cellOf(at) };
    this.#next += 1;
    this.#filed.set(item, filed);
    this.#cellList(filed.cell).push(filed);
  }

  /** `item` now stands at `at`; it keeps its place in the order. */
  move(item: T, at: Vec2): void {
    const filed = this.#filed.get(item);
    if (filed === undefined) {
      return;
    }
    const cell = cellOf(at);
    if (cell === filed.cell) {
      return;
    }
    this.#unfile(filed);
    filed.cell = cell;
    this.#cellList(cell).push(filed);
  }

  remove(item: T): void {
    const filed = this.#filed.get(item);
    if (filed !== undefined) {
      this.#unfile(filed);
      this.#filed.delete(item);
    }
  }

  /** Everything filed in a cell the box from `min` to `max` touches, in the order it was filed: `into`, emptied and filled. */
  near(min: Vec2, max: Vec2, into: T[] = []): T[] {
    const found = this.#scratch;
    found.length = 0;
    const [left, right] = [Math.floor(min.x / CELL), Math.floor(max.x / CELL)];
    const [top, bottom] = [Math.floor(min.y / CELL), Math.floor(max.y / CELL)];
    for (let column = left; column <= right; column += 1) {
      for (let row = top; row <= bottom; row += 1) {
        const list = this.#cells.get(cellKey(column, row));
        if (list !== undefined) {
          for (const filed of list) {
            found.push(filed);
          }
        }
      }
    }
    found.sort((a, b) => a.order - b.order);
    into.length = 0;
    for (const { item } of found) {
      into.push(item);
    }
    return into;
  }

  #cellList(cell: number): Filed<T>[] {
    let list = this.#cells.get(cell);
    if (list === undefined) {
      list = [];
      this.#cells.set(cell, list);
    }
    return list;
  }

  #unfile(filed: Filed<T>): void {
    const list = this.#cells.get(filed.cell);
    if (list === undefined) {
      return;
    }
    const at = list.indexOf(filed);
    if (at >= 0) {
      list.splice(at, 1);
    }
  }
}
