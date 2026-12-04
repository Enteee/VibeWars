import { segment, segmentsIntersect, type Vec2 } from "@vibewars/game-core";

import { shapesOverlap } from "./geometry.js";

/**
 * The organic roughening of a map's water, zones and edge (#4251, #4303,
 * ADR-0062): an authored polygon gets coves, points and a ragged rim.
 * `pnpm maps:roughen` runs it once and writes the result into the map,
 * so the simulation, the bots and the renderer read one shape and never
 * call this. The study (`scripts/assets/organic-edges-study.mjs`) draws
 * with it too, so the two cannot drift.
 *
 * Deterministic, integer coordinates, no `Math.random`.
 */

/** What is roughened, each with its own feel. */
export type RoughenKind = "deep-water" | "shallow-water" | "zone" | "map-edge" | "paving" | "pit";

/**
 * Each kind's numbers (the study's table): segments of at most `L`
 * units, displaced by up to `A`, the coarsest wave `F` long. `group` seeds
 * the coarse octave: deep and shallow water share it, so a shallow
 * inside its deep water drifts with it.
 */
export const ROUGHEN: Readonly<
  Record<
    RoughenKind,
    {
      readonly L: number;
      readonly A: number;
      readonly F: number;
      readonly group: string;
    }
  >
> = {
  "deep-water": { L: 36, A: 56, F: 190, group: "water" },
  "shallow-water": { L: 36, A: 56, F: 190, group: "water" },
  zone: { L: 40, A: 24, F: 200, group: "zone" },
  "map-edge": { L: 30, A: 40, F: 260, group: "edge" },
  paving: { L: 20, A: 9, F: 100, group: "paving" },
  // A gorge's rim (#4703): coves and points, never so deep a thin gorge closes.
  pit: { L: 36, A: 28, F: 220, group: "pit" },
};

/** Nothing moves this near a keep-out point; the displacement is full at twice it. */
export const ROUGHEN_KEEP_OUT = 60;

/** How many times the amplitude halves before a shape stays as authored. */
const HALVINGS = 3;

/** How near another element's authored edge a point counts as on it, and is pinned. */
const PINNED_WITHIN = 2;

/**
 * Water whose shore runs this near an earlier water's shore follows it
 * (#4381): the two share one wavy seam, the gap between them kept.
 */
export const SEAM_WITHIN = 10;

/** A paving's point this near a shore moves with it (#4381): a bank keeps its width. */
export const BANK_WITHIN = 40;

/** One of a map's symmetries: where it takes a point. */
export type Symmetry = (point: Vec2) => Vec2;

/** Who a polygon is, and what it must keep clear of. */
export interface RoughenOptions {
  readonly mapId: string;
  readonly elementId: string;
  readonly kind: RoughenKind;
  /** Spawns, objectives, levers, gates: nothing moves within `ROUGHEN_KEEP_OUT` of one. */
  readonly keepOut: readonly Vec2[];
  /** Other elements' authored outlines: a point on one does not move, so shapes that meet keep meeting. */
  readonly pinned: readonly (readonly Vec2[])[];
  /** Outlines the result must not cross, unless the authored shape already did. */
  readonly siblings: readonly (readonly Vec2[])[];
  /** A deep water's roughened outline that this shallow lay inside, and must stay inside. */
  readonly inside?: readonly Vec2[];
  /** Outlines that must stay inside the result, touching allowed, unless the authored shape already let one out. */
  readonly contains?: readonly (readonly Vec2[])[];
  /** Outlines the result must not overlap, touching included, unless the authored shape already did. */
  readonly apart?: readonly (readonly Vec2[])[];
  /** The map's symmetries, identity first: a shape they take onto itself comes out symmetric. */
  readonly symmetry?: readonly Symmetry[];
  /** Segments of at most this long, if longer than the kind's `L`: fewer corners on a long outline. */
  readonly segment?: number;
  /** What every amplitude is multiplied by, 1 if absent (#4411): the tool backs off from a map the tests would reject. */
  readonly scale?: number;
  /** The map's size: a point pushed off the map is pulled back onto its edge. */
  readonly within: { readonly width: number; readonly height: number };
  /** Roughened shores this one follows where it runs within `SEAM_WITHIN` of one (#4381), instead of being pinned to it. */
  readonly follow?: readonly Lead[];
  /** The authored outlines of water that will follow this one (#4381): the result must not cross them as they will be. */
  readonly followers?: readonly (readonly Vec2[])[];
}

/** A roughened polygon, and how many times its amplitude was halved to fit. */
export interface Roughened {
  readonly points: Vec2[];
  readonly halvings: number;
  /** Where each of `points` was before it moved: what a follower reads it by. */
  readonly lead: Lead;
}

/** A roughened outline others follow (#4381): its points before (`from`) and after (`to`), index for index. */
export interface Lead {
  readonly from: readonly Vec2[];
  readonly to: readonly Vec2[];
}

/** FNV-1a, 32 bit: a seed from a string. */
export function hashString(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

/** A lattice value in [0, 1) from a seed and a cell. */
function lattice(seed: number, ix: number, iy: number): number {
  let hash = Math.imul(seed ^ Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263), 1274126177);
  hash = Math.imul(hash ^ (hash >>> 13), 1103515245);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** 2D value noise in [0, 1). */
function noise2(seed: number, x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const a = lattice(seed, ix, iy);
  const b = lattice(seed, ix + 1, iy);
  const c = lattice(seed, ix, iy + 1);
  const d = lattice(seed, ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/**
 * The displacement field at a point, in [-1, 1]: three octaves, weights
 * 0.57 / 0.29 / 0.14 (visual-style §4), wavelengths F, F/2, F/4. The
 * first is seeded by `groupSeed`, the other two by `ownSeed`.
 */
function field(groupSeed: number, ownSeed: number, x: number, y: number, F: number): number {
  const o1 = noise2(groupSeed, x / F, y / F);
  const o2 = noise2(ownSeed, x / (F / 2) + 17.3, y / (F / 2) - 5.1);
  const o3 = noise2(ownSeed + 1, x / (F / 4) - 9.7, y / (F / 4) + 31.9);
  return Math.max(-1, Math.min(1, ((0.57 * o1 + 0.29 * o2 + 0.14 * o3) * 2 - 1) * 2.2));
}

/** Within this, a point's image is a point of the shape. */
const SAME_POINT = 0.5;

/**
 * Where each symmetry of `symmetry` takes each of `points`, by index:
 * `undefined` unless every one takes the polygon onto itself, point for
 * point, turning it or mirroring it.
 */
function selfImages(
  points: readonly Vec2[],
  symmetry: readonly Symmetry[],
): ((index: number) => number)[] | undefined {
  const n = points.length;
  const near = (p: Vec2, q: Vec2): boolean => Math.hypot(p.x - q.x, p.y - q.y) <= SAME_POINT;
  const maps: ((index: number) => number)[] = [];
  for (const image of symmetry) {
    const first = image(at(points, 0));
    const to = points.findIndex((point) => near(point, first));
    if (to < 0) return undefined;
    const ways = [(i: number) => (to + i) % n, (i: number) => (((to - i) % n) + n) % n];
    const way = ways.find((map) =>
      points.every((point, i) => near(image(point), at(points, map(i)))),
    );
    if (way === undefined) return undefined;
    maps.push(way);
  }
  return maps;
}
/** `points` with each one that is an earlier one's image, by `mirrors`, set to it. */
function symmetrize(
  points: readonly Vec2[],
  mirrors: readonly ((index: number) => number)[],
  symmetry: readonly Symmetry[],
): Vec2[] {
  const out = [...points];
  const done = new Set<number>();
  points.forEach((point, index) => {
    if (done.has(index)) return;
    mirrors.forEach((map, k) => {
      const image = symmetry[k];
      const to = map(index);
      if (image === undefined || done.has(to)) return;
      const { x, y } = image(point);
      out[to] = { x: Math.round(x), y: Math.round(y) };
      done.add(to);
    });
  });
  return out;
}

/** Twice the signed area of a closed polygon. */
function area2(points: readonly Vec2[]): number {
  return points.reduce((sum, a, index) => {
    const b = points[(index + 1) % points.length] ?? a;
    return sum + (a.x * b.y - b.x * a.y);
  }, 0);
}

/** Whether segments `ab` and `cd` cross, touching not counted. */
function segCross(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const turn = (p: Vec2, q: Vec2, r: Vec2): number =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
}

const at = (points: readonly Vec2[], index: number): Vec2 => {
  const point = points[((index % points.length) + points.length) % points.length];
  if (point === undefined) {
    throw new Error("an empty polygon");
  }
  return point;
};

/** Whether no two sides of a closed polygon cross or touch, but neighbours at their corner: the schema's test. */
export function polygonIsSimple(points: readonly Vec2[]): boolean {
  const n = points.length;
  const side = (index: number) => segment(at(points, index), at(points, index + 1));
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segmentsIntersect(side(i), side(j))) {
        return false;
      }
    }
  }
  return true;
}

/** Whether any side of `p` crosses any side of `q`. */
function polygonsCross(p: readonly Vec2[], q: readonly Vec2[]): boolean {
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      if (segCross(at(p, i), at(p, i + 1), at(q, j), at(q, j + 1))) return true;
    }
  }
  return false;
}

/** Whether `point` is inside the closed polygon `q`, by crossings. */
function inPolygon(point: Vec2, q: readonly Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const a = at(q, i);
    const b = at(q, j);
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Where along the side `ab` (0 to 1) `point` is nearest it, and how far off. */
function toSide(point: Vec2, a: Vec2, b: Vec2): { t: number; distance: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(
    0,
    Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)),
  );
  return { t, distance: Math.hypot(point.x - (a.x + dx * t), point.y - (a.y + dy * t)) };
}

/** Whether `point` lies within `PINNED_WITHIN` of a side of the closed polygon `q`. */
function onOutline(point: Vec2, q: readonly Vec2[]): boolean {
  for (let i = 0; i < q.length; i++) {
    const a = at(q, i);
    const b = at(q, i + 1);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(
      0,
      Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)),
    );
    if (Math.hypot(point.x - (a.x + dx * t), point.y - (a.y + dy * t)) < PINNED_WITHIN) {
      return true;
    }
  }
  return false;
}

/** Whether `outer` holds `inner`: every corner inside or on it, and no sides crossing. */
function holds(outer: readonly Vec2[], inner: readonly Vec2[]): boolean {
  return (
    inner.every((point) => inPolygon(point, outer) || onOutline(point, outer)) &&
    !polygonsCross(outer, inner)
  );
}

/**
 * How a point near a lead's `from` outline moves with it: the nearest
 * one's move, read along its side, weighted 1 up to `within` and fading
 * to 0 at twice it. `undefined` farther off.
 */
function ledBy(
  point: Vec2,
  leads: readonly Lead[],
  within: number,
): { by: Vec2; weight: number } | undefined {
  let best: { by: Vec2; distance: number } | undefined;
  for (const { from, to } of leads) {
    for (let i = 0; i < from.length; i++) {
      const a = at(from, i);
      const b = at(from, i + 1);
      const { t, distance } = toSide(point, a, b);
      if (distance < (best?.distance ?? Number.POSITIVE_INFINITY)) {
        const p = at(to, i);
        const q = at(to, i + 1);
        best = {
          distance,
          by: {
            x: (p.x - a.x) * (1 - t) + (q.x - b.x) * t,
            y: (p.y - a.y) * (1 - t) + (q.y - b.y) * t,
          },
        };
      }
    }
  }
  if (best === undefined || best.distance >= 2 * within) return undefined;
  return { by: best.by, weight: Math.min(1, (2 * within - best.distance) / within) };
}

/**
 * `points` with every lead point that lies on one of its sides put in
 * as a corner, in order: where two shores touch, the follower is cut
 * where its lead is, so the shared stretch comes out the same polyline.
 */
function withLeadCorners(points: readonly Vec2[], leads: readonly Lead[]): Vec2[] {
  const corners = leads.flatMap(({ from }) => from);
  const out: Vec2[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = at(points, i);
    const b = at(points, i + 1);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length2 = dx * dx + dy * dy || 1;
    const on = corners
      .map((point) => ({ point, t: ((point.x - a.x) * dx + (point.y - a.y) * dy) / length2 }))
      .filter(
        ({ point, t }) =>
          t > 0 &&
          t < 1 &&
          Math.hypot(point.x - (a.x + dx * t), point.y - (a.y + dy * t)) < PINNED_WITHIN,
      )
      .sort((p, q) => p.t - q.t);
    out.push(a, ...on.map(({ point }) => point));
  }
  return out;
}

/** `points` as they will be once they follow `lead` where they run beside it, and no farther: a follower, foreseen. */
function followed(points: readonly Vec2[], lead: Lead): Vec2[] {
  return withLeadCorners(points, [lead]).map((point) => {
    const by = ledBy(point, [lead], SEAM_WITHIN);
    const weight = by?.weight ?? 0;
    return { x: point.x + (by?.by.x ?? 0) * weight, y: point.y + (by?.by.y ?? 0) * weight };
  });
}

/** `points` with every side cut into equal segments of at most `length`; the corners stay. */
function subdivide(points: readonly Vec2[], length: number): Vec2[] {
  const cut: Vec2[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = at(points, i);
    const b = at(points, i + 1);
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / length));
    for (let k = 0; k < n; k++) {
      cut.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
    }
  }
  return cut;
}

/**
 * `points`, a closed polygon, roughened as its kind is (`ROUGHEN`): every
 * side cut into segments of at most L, every point moved along the
 * normal of its neighbours' chord by A times the field, less near a
 * keep-out (none within 60 units, full at 120), not at all on a pinned
 * outline, and never off the map. The result must be simple, cross no sibling the authored
 * shape did not, lie inside `inside` if given, and hold each of
 * `contains` the authored shape held, and overlap none of `apart` it
 * did not; if not, A halves, up
 * to three times. `undefined` when even that fails: the caller keeps the
 * authored shape.
 */
export function roughenPolygon(
  points: readonly Vec2[],
  options: RoughenOptions,
): Roughened | undefined {
  const { L, A, F, group } = ROUGHEN[options.kind];
  const groupSeed = hashString(`${options.mapId}:${group}`);
  const ownSeed = hashString(`${options.mapId}:${options.elementId}`);
  const sign = Math.sign(area2(points)) || 1;
  const follow = options.follow ?? [];
  const cut = subdivide(withLeadCorners(points, follow), Math.max(L, options.segment ?? L));
  const led = cut.map((point) => ledBy(point, follow, SEAM_WITHIN));
  const normal = (index: number): Vec2 => {
    const p = at(cut, index - 1);
    const q = at(cut, index + 1);
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const length = Math.hypot(dx, dy) || 1;
    // A pit's rim moves only north or south (#4703): each north-south line
    // still crosses it twice, and its east and west ends stay put.
    return {
      x: options.kind === "pit" ? 0 : (dy / length) * sign,
      y: (-dx / length) * sign,
    };
  };
  // Where a held shape meets this one, its corners are kept out of: the border between stays.
  const keepOut = [
    ...options.keepOut,
    ...(options.contains ?? []).flatMap((inner) =>
      inner.filter((corner) => onOutline(corner, points)),
    ),
  ];
  const calm = (point: Vec2): number => {
    if (options.pinned.some((outline) => onOutline(point, outline))) return 0;
    let nearest = Number.POSITIVE_INFINITY;
    for (const keep of keepOut) {
      nearest = Math.min(nearest, Math.hypot(point.x - keep.x, point.y - keep.y));
    }
    return Math.max(0, Math.min(1, (nearest - ROUGHEN_KEEP_OUT) / ROUGHEN_KEEP_OUT));
  };
  const strength = cut.map(calm);
  const symmetry = options.symmetry ?? [];
  const mirrors = symmetry.length > 1 ? selfImages(cut, symmetry) : undefined;
  const crossedBefore = options.siblings.map((sibling) => polygonsCross(points, sibling));
  const contains = (options.contains ?? []).filter((inner) => holds(points, inner));
  const overlaps = (p: readonly Vec2[], q: readonly Vec2[]): boolean =>
    shapesOverlap({ kind: "polygon", points: p }, { kind: "polygon", points: q });
  const apart = (options.apart ?? []).filter((other) => !overlaps(points, other));
  for (
    let halvings = 0, amplitude = A * (options.scale ?? 1);
    halvings <= HALVINGS;
    halvings++, amplitude /= 2
  ) {
    const moved = cut.map((point, index) => {
      const towards = normal(index);
      const { width, height } = options.within;
      const seam = led[index];
      if (seam?.weight === 1) {
        // On a seam: exactly where the shore it follows went.
        return { x: Math.round(point.x + seam.by.x), y: Math.round(point.y + seam.by.y) };
      }
      let by = amplitude * field(groupSeed, ownSeed, point.x, point.y, F) * (strength[index] ?? 0);
      // A symmetric shape's point moves only as far as keeps every image of it on the map.
      const onMap = ({ x, y }: Vec2): boolean => x >= 0 && y >= 0 && x <= width && y <= height;
      while (
        mirrors !== undefined &&
        by !== 0 &&
        !symmetry.every((image) =>
          onMap(image({ x: point.x + towards.x * by, y: point.y + towards.y * by })),
        )
      ) {
        by = Math.abs(by) < 1 ? 0 : by / 2;
      }
      // Beside a seam, its move fades into this shape's own.
      const weight = seam?.weight ?? 0;
      const x = point.x + towards.x * by * (1 - weight) + (seam?.by.x ?? 0) * weight;
      const y = point.y + towards.y * by * (1 - weight) + (seam?.by.y ?? 0) * weight;
      return {
        x: Math.min(width, Math.max(0, Math.round(x))),
        y: Math.min(height, Math.max(0, Math.round(y))),
      };
    });
    // A shape its map's symmetry takes onto itself is made symmetric: each point is its first image's image.
    const out = mirrors === undefined ? moved : symmetrize(moved, mirrors, symmetry);
    const { inside } = options;
    const lead = { from: cut, to: out };
    if (
      polygonIsSimple(out) &&
      follow.every(({ to }) => !polygonsCross(out, to)) &&
      (options.followers ?? []).every((other) => !polygonsCross(out, followed(other, lead))) &&
      options.siblings.every(
        (sibling, index) => crossedBefore[index] === true || !polygonsCross(out, sibling),
      ) &&
      (inside === undefined || out.every((point) => inPolygon(point, inside))) &&
      contains.every((inner) => holds(out, inner)) &&
      apart.every((other) => !overlaps(out, other))
    ) {
      return { points: out, halvings, lead };
    }
  }
  return undefined;
}

/**
 * Whether the closed polygon `points` runs within `distance` of the
 * outline `shore` along at least `share` of its length: `share` 0 asks
 * whether they come that near at all.
 */
export function runsAlong(
  points: readonly Vec2[],
  shore: readonly Vec2[],
  distance: number,
  share: number,
): boolean {
  const samples = subdivide(points, 4);
  const near = samples.filter((point) => {
    for (let i = 0; i < shore.length; i++) {
      const a = at(shore, i);
      const b = at(shore, i + 1);
      if (toSide(point, a, b).distance <= distance) return true;
    }
    return false;
  }).length;
  return share === 0 ? near > 0 : near >= share * samples.length;
}

/** What a paving that hugs a shore keeps to as it follows it (#4381). */
export interface FollowOptions {
  /** The roughened shores it follows. */
  readonly follow: readonly Lead[];
  /** Segments of at most this long. */
  readonly segment: number;
  /** Outlines the result must not cross, unless the authored shape already did. */
  readonly siblings: readonly (readonly Vec2[])[];
  /** Outlines the result must not overlap, unless the authored shape already did. */
  readonly apart: readonly (readonly Vec2[])[];
  /** The map's size: a point pushed off the map is pulled back onto its edge. */
  readonly within: { readonly width: number; readonly height: number };
}

/**
 * A paving that hugs a shore, moved with it (#4381): every point within
 * `BANK_WITHIN` of a followed shore moves as the shore beside it did,
 * fading out over as far again; the rest stays. A bank or a lip keeps
 * its width. `undefined` when the result is not simple, crosses a
 * sibling or overlaps something apart that the authored shape did not:
 * the caller keeps it as authored.
 */
export function followShore(points: readonly Vec2[], options: FollowOptions): Vec2[] | undefined {
  const { width, height } = options.within;
  const out = subdivide(points, options.segment).map((point) => {
    const lead = ledBy(point, options.follow, BANK_WITHIN);
    const weight = lead?.weight ?? 0;
    return {
      x: Math.min(width, Math.max(0, Math.round(point.x + (lead?.by.x ?? 0) * weight))),
      y: Math.min(height, Math.max(0, Math.round(point.y + (lead?.by.y ?? 0) * weight))),
    };
  });
  const overlaps = (p: readonly Vec2[], q: readonly Vec2[]): boolean =>
    shapesOverlap({ kind: "polygon", points: p }, { kind: "polygon", points: q });
  const fits =
    polygonIsSimple(out) &&
    options.siblings.every(
      (sibling) => polygonsCross(points, sibling) || !polygonsCross(out, sibling),
    ) &&
    options.apart.every((other) => overlaps(points, other) || !overlaps(out, other));
  return fits ? out : undefined;
}

/**
 * Whether `points` already look roughened as `kind`: more than 16 points,
 * at least one every 2 L of perimeter (the roughening gives one every L
 * or so). An authored shape that dense is a small round pool of a dozen
 * corners; one with that many corners is a long, sparse river. The tool
 * refuses to roughen a map twice.
 */
export function looksRoughened(points: readonly Vec2[], kind: RoughenKind): boolean {
  let perimeter = 0;
  for (let i = 0; i < points.length; i++) {
    const a = at(points, i);
    const b = at(points, i + 1);
    perimeter += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return points.length > 16 && points.length >= perimeter / (2 * ROUGHEN[kind].L);
}
