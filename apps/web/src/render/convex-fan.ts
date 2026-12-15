/**
 * The triangles of a convex polygon as a fan from its first point, in
 * earcut's shape (#5244): `polygon` is flat `x, y` pairs, the result is
 * point indices, three a triangle. `undefined` when the polygon is not
 * convex, or has no area, and then earcut has to cut it. A convex polygon
 * turns one way at every corner and winds round once; repeated points,
 * such as a closed path's last, and straight corners do not count, and
 * their triangles have no area, so they draw nothing.
 *
 * A fan covers exactly what earcut's triangles cover, each pixel once, so
 * a fill drawn either way looks the same: it only costs less.
 */
export function convexFan(polygon: readonly number[]): number[] | undefined {
  const count = polygon.length >> 1;
  if (count < 3) {
    return undefined;
  }
  const x = new SignFlips();
  const y = new SignFlips();
  let turn = 0;
  let firstX = 0;
  let firstY = 0;
  let lastX = 0;
  let lastY = 0;
  for (let i = 0; i < count; i += 1) {
    const to = ((i + 1) % count) * 2;
    const dx = (polygon[to] ?? 0) - (polygon[i * 2] ?? 0);
    const dy = (polygon[to + 1] ?? 0) - (polygon[i * 2 + 1] ?? 0);
    if (dx === 0 && dy === 0) {
      continue;
    }
    if (lastX === 0 && lastY === 0) {
      firstX = dx;
      firstY = dy;
    } else {
      turn = cornerTurn(lastX, lastY, dx, dy, turn);
      if (Number.isNaN(turn)) {
        return undefined;
      }
    }
    x.add(dx);
    y.add(dy);
    lastX = dx;
    lastY = dy;
  }
  turn = cornerTurn(lastX, lastY, firstX, firstY, turn);
  if (Number.isNaN(turn) || turn === 0 || x.total() > 2 || y.total() > 2) {
    return undefined;
  }
  const fan: number[] = [];
  for (let i = 1; i < count - 1; i += 1) {
    fan.push(0, i, i + 1);
  }
  return fan;
}

/**
 * The way the corner from edge `a` to edge `b` turns, -1 or 1, carried on
 * from `turn`, the way the corners so far turned (0 for none yet). NaN when
 * it turns the other way, or straight back: a spike. Straight on is a
 * point on a side, and keeps `turn`.
 */
function cornerTurn(ax: number, ay: number, bx: number, by: number, turn: number): number {
  const cross = Math.sign(ax * by - ay * bx);
  if (cross === 0) {
    return ax * bx + ay * by > 0 ? turn : NaN;
  }
  return turn === 0 || cross === turn ? cross : NaN;
}

/** How often a closed path reverses along one axis: twice at most, convex. */
class SignFlips {
  private first = 0;
  private last = 0;
  private flips = 0;

  public add(delta: number): void {
    const sign = Math.sign(delta);
    if (sign === 0) {
      return;
    }
    if (this.first === 0) {
      this.first = sign;
    } else if (sign !== this.last) {
      this.flips += 1;
    }
    this.last = sign;
  }

  /** Its reversals, the one from the last edge back to the first included. */
  public total(): number {
    return this.flips + (this.last !== this.first ? 1 : 0);
  }
}
