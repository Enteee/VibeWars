import { distancePointToSegment, pointInPolygon, type Vec2 } from "@vibewars/game-core";
import { hashString } from "@vibewars/game-maps/roughen";
import type { OutsideKind } from "@vibewars/game-maps/schema";

import { OUTSIDE_LOOK } from "./arena-palette.js";
import { boxUnder, type CellBox, coverBoxes } from "./cell-cover.js";
import { type HazardPainter, hash, paintRock } from "./hazard-marks.js";
import { seeded } from "./zone-painter.js";

/**
 * The natural land outside a map's ground outline (#3066,
 * docs/art/3066-3067-outside-structures.md): a cliff drop, massed rock,
 * deep forest or deep water. Its body is one tile per kind, painted once
 * and repeated, so a map's whole outside costs a sprite, not a scatter of
 * shapes per frame; its edge is a line the ground side owns, traced along
 * the outline.
 */

/** A tile's side, world units: big enough that its repeat is hard to see. */
export const OUTSIDE_TILE = 256;
/** How far past the map's rectangle the outside is painted: past what a camera on the ground sees. */
export const OUTSIDE_MARGIN = 1600;

/** What a tile is painted with: a hazard's calls and a rectangle. */
export interface OutsidePainter extends HazardPainter {
  fillRect(x: number, y: number, width: number, height: number): void;
}

/** What an edge is traced and its chunks filled with. */
export interface EdgePainter {
  lineStyle(width: number, colour: number, alpha: number): void;
  strokeOutline(outline: readonly Vec2[]): void;
  /** An open line, its ends not joined. */
  strokeLine(points: readonly Vec2[]): void;
  fillStyle(colour: number, alpha: number): void;
  fillPolygon(points: readonly Vec2[]): void;
}

/** Paints one tile of `kind` at the origin, `OUTSIDE_TILE` square; it repeats without a seam. */
export function paintOutsideTile(painter: OutsidePainter, kind: OutsideKind): void {
  const look = OUTSIDE_LOOK[kind];
  painter.fillStyle(look.base, 1);
  painter.fillRect(0, 0, OUTSIDE_TILE, OUTSIDE_TILE);
  paintGrain(painter, look.grain, kind.length);
  TILE_ART[kind](painter);
}

/** Specks of two tones over the base, so the outside is never a flat slab. */
function paintGrain(painter: OutsidePainter, tones: readonly number[], seed: number): void {
  for (let k = 0; k < 360; k += 1) {
    const tone = tones[k % tones.length];
    if (tone === undefined) {
      continue;
    }
    const size = 2 + hash(seed * 1000 + k * 3) * 4;
    painter.fillStyle(tone, 0.8);
    painter.fillRect(
      hash(seed * 1000 + k * 3 + 1) * (OUTSIDE_TILE - size),
      hash(seed * 1000 + k * 3 + 2) * (OUTSIDE_TILE - size),
      size,
      size,
    );
  }
}

/**
 * The `cells` × `cells` jittered grid a tile's bodies stand on, sorted
 * north to south so a southern body overlaps a northern one, as it would.
 */
function scatter(cells: number, seed: number): readonly Vec2[] {
  const cell = OUTSIDE_TILE / cells;
  const points: Vec2[] = [];
  for (let row = 0; row < cells; row += 1) {
    for (let column = 0; column < cells; column += 1) {
      const n = seed + row * cells + column;
      points.push({
        x: (column + 0.15 + hash(n * 5) * 0.7) * cell,
        y: (row + 0.15 + hash(n * 5 + 1) * 0.7) * cell,
      });
    }
  }
  return points.sort((a, b) => a.y - b.y);
}

/** Calls `paint` at `at` and at each copy of it a tile away that `reach` brings into the tile. */
export function wrapped(at: Vec2, reach: number, paint: (at: Vec2) => void): void {
  for (const dy of [-OUTSIDE_TILE, 0, OUTSIDE_TILE]) {
    for (const dx of [-OUTSIDE_TILE, 0, OUTSIDE_TILE]) {
      const x = at.x + dx;
      const y = at.y + dy;
      if (
        x + reach >= 0 &&
        x - reach <= OUTSIDE_TILE &&
        y + reach >= 0 &&
        y - reach <= OUTSIDE_TILE
      ) {
        paint({ x, y });
      }
    }
  }
}

const TILE_ART: Record<OutsideKind, (painter: OutsidePainter) => void> = {
  // Falling strata, faint: the face of a drop seen from above.
  cliff: (painter) => {
    const look = OUTSIDE_LOOK.cliff;
    for (const [k, at] of scatter(4, 11).entries()) {
      const length = 24 + hash(k * 7) * 40;
      wrapped(at, length, (here) => {
        painter.lineStyle(1.5, look.streak, 0.35);
        painter.lineBetween(
          here.x - length / 2,
          here.y,
          here.x + length / 2,
          here.y + length * 0.06,
        );
      });
    }
  },
  // Massed chiselled boulders, the hazard rock's recipe, big ones and small between.
  rock: (painter) => {
    const big = scatter(4, 23).map((at, k) => ({ at, radius: 20 + hash(k * 11) * 10, seed: k }));
    const small = scatter(4, 61).map((at, k) => ({
      at: {
        x: (at.x + OUTSIDE_TILE / 8) % OUTSIDE_TILE,
        y: (at.y + OUTSIDE_TILE / 8) % OUTSIDE_TILE,
      },
      radius: 10 + hash(k * 13) * 6,
      seed: 100 + k,
    }));
    for (const rock of [...small, ...big].sort((a, b) => a.at.y - b.at.y)) {
      wrapped(rock.at, rock.radius * 1.6, (here) => {
        paintRock(painter, here, rock.radius, hash(rock.seed * 17) * Math.PI, rock.seed, 1);
      });
    }
  },
  // Overlapping canopies lit from the NW, each with its trunk's shadow to the SE.
  forest: (painter) => {
    const look = OUTSIDE_LOOK.forest;
    for (const [k, at] of scatter(5, 37).entries()) {
      const radius = 22 + hash(k * 19) * 8;
      wrapped(at, radius * 1.4, (here) => {
        painter.fillStyle(look.shadow, 0.7);
        painter.fillCircle(here.x + radius * 0.3, here.y + radius * 0.35, radius);
        painter.fillStyle(look.canopy, 1);
        painter.fillCircle(here.x, here.y, radius);
        painter.fillStyle(look.lit, 1);
        painter.fillCircle(here.x - radius * 0.22, here.y - radius * 0.22, radius * 0.62);
        painter.fillStyle(look.spot, 1);
        painter.fillCircle(here.x - radius * 0.4, here.y - radius * 0.4, radius * 0.24);
      });
    }
  },
  // Still water: thin ripples, a shallow chevron each.
  "deep-water": (painter) => {
    const look = OUTSIDE_LOOK["deep-water"];
    for (const [k, at] of scatter(4, 47).entries()) {
      const half = 8 + hash(k * 23) * 8;
      wrapped(at, half * 2, (here) => {
        painter.lineStyle(1.2, look.ripple, 0.7);
        painter.lineBetween(here.x - half, here.y, here.x, here.y - 2);
        painter.lineBetween(here.x, here.y - 2, here.x + half, here.y);
      });
    }
  },
  // Packed basalt columns seen from above: six-sided tops lit from the NW, each
  // with its shadow to the SE, a dull ember in the gaps between some.
  basalt: (painter) => {
    const look = OUTSIDE_LOOK.basalt;
    for (const [k, at] of scatter(5, 53).entries()) {
      const radius = 17 + hash(k * 29) * 7;
      const turn = hash(k * 31) * (Math.PI / 3);
      const glows = hash(k * 37) < 0.35;
      wrapped(at, radius * 1.5, (here) => {
        const corner = (step: number, scale: number, dx: number, dy: number): Vec2 => ({
          x: here.x + dx + Math.cos(turn + (step * Math.PI) / 3) * radius * scale,
          y: here.y + dy + Math.sin(turn + (step * Math.PI) / 3) * radius * scale,
        });
        const hexagon = (
          colour: number,
          alpha: number,
          scale: number,
          dx: number,
          dy: number,
        ): void => {
          painter.fillStyle(colour, alpha);
          for (let step = 0; step < 6; step += 1) {
            const a = corner(step, scale, dx, dy);
            const b = corner(step + 1, scale, dx, dy);
            painter.fillTriangle(here.x + dx, here.y + dy, a.x, a.y, b.x, b.y);
          }
        };
        if (glows) {
          painter.fillStyle(look.ember, 0.35);
          painter.fillCircle(here.x + radius * 0.3, here.y + radius * 0.35, radius * 1.2);
        }
        hexagon(look.crack, 0.85, 1.05, radius * 0.25, radius * 0.3);
        hexagon(look.top, 1, 1, 0, 0);
        hexagon(look.lit, 1, 0.55, -radius * 0.18, -radius * 0.18);
      });
    }
  },
};

/** One stroke of an edge: `offset` world units to the outside of the outline, negative to the ground. */
interface EdgeStroke {
  readonly offset: number;
  readonly width: number;
  readonly colour: number;
  readonly alpha: number;
}

/**
 * Each kind's edge (#4304, docs/art/organic-edges-study.md, treatment B):
 * a crevice along the outline, outermost first; the ground's rim, broken
 * into lengths over it; and tumbled chunks outside, their sides and their
 * lit tops. Every part is darker than a playable floor (§6).
 */
interface EdgeLook {
  readonly crevice: readonly EdgeStroke[];
  readonly rim: EdgeStroke;
  readonly chunk: { readonly side: number; readonly top: number; readonly shadow: number };
}

export const OUTSIDE_EDGE: Record<OutsideKind, EdgeLook> = {
  // A haze falling away below, a dark crevice, a pale lip; scree below it.
  cliff: {
    crevice: [
      { offset: 20, width: 32, colour: OUTSIDE_LOOK.cliff.deep, alpha: 0.2 },
      { offset: 4, width: 8, colour: OUTSIDE_LOOK.cliff.deep, alpha: 0.9 },
    ],
    rim: { offset: -1.25, width: 2.5, colour: OUTSIDE_LOOK.cliff.lip, alpha: 1 },
    chunk: {
      side: OUTSIDE_LOOK.cliff.streak,
      top: OUTSIDE_LOOK.cliff.lip,
      shadow: OUTSIDE_LOOK.cliff.deep,
    },
  },
  // A dark crevice, a thin pale rim, broken stone.
  rock: {
    crevice: [{ offset: 3, width: 6, colour: OUTSIDE_LOOK.rock.crevice, alpha: 1 }],
    rim: { offset: -0.75, width: 1.5, colour: OUTSIDE_LOOK.rock.rim, alpha: 0.9 },
    chunk: {
      side: OUTSIDE_LOOK.rock.chunk,
      top: OUTSIDE_LOOK.rock.rim,
      shadow: OUTSIDE_LOOK.rock.crevice,
    },
  },
  // A soft dark shadow, no line; mossy stones under the trees.
  forest: {
    crevice: [{ offset: 3, width: 6, colour: OUTSIDE_LOOK.forest.shadow, alpha: 0.9 }],
    rim: { offset: -5, width: 10, colour: OUTSIDE_LOOK.forest.shadow, alpha: 0.3 },
    chunk: {
      side: OUTSIDE_LOOK.forest.canopy,
      top: OUTSIDE_LOOK.forest.lit,
      shadow: OUTSIDE_LOOK.forest.shadow,
    },
  },
  // Shallows, then the shore, as the deep water's shoreline; wet stones off it.
  "deep-water": {
    crevice: [{ offset: 5, width: 10, colour: OUTSIDE_LOOK["deep-water"].ripple, alpha: 0.8 }],
    rim: { offset: -1.5, width: 3, colour: OUTSIDE_LOOK["deep-water"].shore, alpha: 1 },
    chunk: {
      side: OUTSIDE_LOOK["deep-water"].ripple,
      top: OUTSIDE_LOOK["deep-water"].shore,
      shadow: OUTSIDE_LOOK["deep-water"].base,
    },
  },
  // A black crevice, a dull ember in it, a rim of pale ash; cooled blocks.
  basalt: {
    crevice: [
      { offset: 3, width: 6, colour: OUTSIDE_LOOK.basalt.crack, alpha: 1 },
      { offset: 3, width: 1.5, colour: OUTSIDE_LOOK.basalt.ember, alpha: 0.7 },
    ],
    rim: { offset: -1.25, width: 2.5, colour: OUTSIDE_LOOK.basalt.ash, alpha: 0.9 },
    chunk: {
      side: OUTSIDE_LOOK.basalt.top,
      top: OUTSIDE_LOOK.basalt.lit,
      shadow: OUTSIDE_LOOK.basalt.crack,
    },
  },
};

/** A chunk of the edge tumbled outside (#4304): its shadow, its body and its lit top. */
export interface RimChunk {
  readonly shadow: readonly Vec2[];
  readonly body: readonly Vec2[];
  readonly top: readonly Vec2[];
}

/** A map edge's parts seeded from its map (#4304): render-only, nothing collides with them. */
export interface OutsideRim {
  /** The lengths the ground's rim is broken into, each an open line. */
  readonly rim: readonly (readonly Vec2[])[];
  readonly chunks: readonly RimChunk[];
}

/** World units of outline per chance of a chunk. */
const CHUNK_SPACING = 30;
/** How many of those chances lay a chunk. */
const CHUNK_SHARE = 0.6;
/** A chunk's radius, smallest and largest, world units. */
const CHUNK_RADIUS = { least: 3, most: 12 };
/** How far past its radius a chunk may roll from the outline. */
const CHUNK_ROLL = 36;
/** The least gap between a chunk and the outline: it never touches the floor. */
const CHUNK_CLEARANCE = 2;
/** A length of the broken rim, and a break in it, shortest and longest, world units. */
const RIM_LENGTH = { least: 24, most: 80 };
const RIM_BREAK = { least: 3, most: 12 };

/**
 * `outline`'s rim of `kind` on map `mapId`: its rim broken where the
 * seed says, and chunks tumbled to the outside, each wholly clear of the
 * ground. The same on every client and every load.
 */
export function outsideRim(mapId: string, kind: OutsideKind, outline: readonly Vec2[]): OutsideRim {
  const random = seeded(hashString(`${mapId}:rim`));
  const between = (range: { readonly least: number; readonly most: number }): number =>
    range.least + random() * (range.most - range.least);
  const rim: Vec2[][] = [];
  const lip = offsetOutline(outline, OUTSIDE_EDGE[kind].rim.offset);
  let drawing = true;
  let left = between(RIM_LENGTH);
  let line: Vec2[] = [lip[0] ?? { x: 0, y: 0 }];
  for (const [at, from] of lip.entries()) {
    const to = lip[(at + 1) % lip.length] ?? from;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    let walked = 0;
    while (length - walked > left) {
      walked += left;
      const cut = lerp(from, to, walked / length);
      if (drawing) {
        line.push(cut);
        rim.push(line);
      }
      line = [cut];
      drawing = !drawing;
      left = between(drawing ? RIM_LENGTH : RIM_BREAK);
    }
    left -= length - walked;
    line.push(to);
  }
  if (drawing && line.length > 1) {
    rim.push(line);
  }

  const out = outwardSign(outline);
  const chunks: RimChunk[] = [];
  outline.forEach((from, at) => {
    const to = outline[(at + 1) % outline.length] ?? from;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const n = normal(from, to);
    for (let walked = random() * CHUNK_SPACING; walked < length; walked += CHUNK_SPACING) {
      if (random() >= CHUNK_SHARE) {
        continue;
      }
      // Most chunks are small and lie near the edge; a few are big, or rolled far.
      const radius = CHUNK_RADIUS.least + random() ** 2 * (CHUNK_RADIUS.most - CHUNK_RADIUS.least);
      const roll = radius + CHUNK_CLEARANCE + random() ** 2 * CHUNK_ROLL;
      const foot = lerp(from, to, walked / length);
      const centre = { x: foot.x + n.x * out * roll, y: foot.y + n.y * out * roll };
      const chunk = rimChunk(centre, radius, random);
      if (clearOf(centre, radius + CHUNK_CLEARANCE, outline)) {
        chunks.push(chunk);
      }
    }
  });
  // Drawn top to bottom, so a chunk lower on screen stands in front.
  chunks.sort((a, b) => (a.body[0]?.y ?? 0) - (b.body[0]?.y ?? 0));
  return { rim, chunks };
}

/** An irregular six-sided chunk at `centre`, squashed as the ground is seen, its top lit from the NW. */
function rimChunk(centre: Vec2, radius: number, random: () => number): RimChunk {
  const turn = random() * Math.PI;
  const body = Array.from({ length: 6 }, (_, k) => {
    const angle = turn + (k * Math.PI) / 3 + (random() - 0.5) * 0.6;
    const reach = radius * (0.7 + 0.3 * random());
    return { x: centre.x + Math.cos(angle) * reach, y: centre.y + Math.sin(angle) * reach * 0.8 };
  });
  const top = body.map((corner) => ({
    x: centre.x - radius * 0.15 + (corner.x - centre.x) * 0.55,
    y: centre.y - radius * 0.2 + (corner.y - centre.y) * 0.55,
  }));
  const shadow = body.map((corner) => ({ x: corner.x + radius * 0.3, y: corner.y + radius * 0.4 }));
  return { shadow, body, top };
}

/**
 * Whether `point` is outside `outline` and at least `reach` from it: a
 * chunk round it, which no corner of reaches past its radius, is clear.
 */
function clearOf(point: Vec2, reach: number, outline: readonly Vec2[]): boolean {
  return (
    !pointInPolygon(point, outline) &&
    outline.every((a, at) => {
      const b = outline[(at + 1) % outline.length] ?? a;
      // A side wholly further off on one axis cannot be near: most are.
      if (
        Math.min(a.x, b.x) - point.x >= reach ||
        point.x - Math.max(a.x, b.x) >= reach ||
        Math.min(a.y, b.y) - point.y >= reach ||
        point.y - Math.max(a.y, b.y) >= reach
      ) {
        return true;
      }
      return distancePointToSegment(point, { a, b }) >= reach;
    })
  );
}

function lerp(from: Vec2, to: Vec2, share: number): Vec2 {
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
}

/** Traces `kind`'s edge along `outline`: its crevice, its broken rim, then its chunks. */
export function paintOutsideEdge(
  painter: EdgePainter,
  kind: OutsideKind,
  outline: readonly Vec2[],
  rim: OutsideRim,
): void {
  const look = OUTSIDE_EDGE[kind];
  for (const stroke of look.crevice) {
    painter.lineStyle(stroke.width, stroke.colour, stroke.alpha);
    painter.strokeOutline(offsetOutline(outline, stroke.offset));
  }
  painter.lineStyle(look.rim.width, look.rim.colour, look.rim.alpha);
  for (const length of rim.rim) {
    painter.strokeLine(length);
  }
  for (const chunk of rim.chunks) {
    painter.fillStyle(look.chunk.shadow, 0.5);
    painter.fillPolygon(chunk.shadow);
    painter.fillStyle(look.chunk.side, 1);
    painter.fillPolygon(chunk.body);
    painter.fillStyle(look.chunk.top, 0.45);
    painter.fillPolygon(chunk.top);
  }
}

/** A mitre may reach this many times the offset at a sharp corner, no further. */
const MITRE_LIMIT = 3;

/** 1 if `outline`'s left normal (`normal`) points out of it, -1 if in: its winding, y down. */
function outwardSign(outline: readonly Vec2[]): number {
  const area = outline.reduce((sum, p, k) => {
    const q = outline[(k + 1) % outline.length] ?? p;
    return sum + p.x * q.y - q.x * p.y;
  }, 0);
  // With y down, a positive shoelace sum winds clockwise on screen, and (dy, -dx) points out.
  return area > 0 ? 1 : -1;
}

/**
 * `outline` moved `offset` outward (negative: inward), each corner along
 * its bisector, whichever way round the outline is wound.
 */
export function offsetOutline(outline: readonly Vec2[], offset: number): readonly Vec2[] {
  const out = outwardSign(outline) * offset;
  return outline.map((p, k) => {
    const before = outline[(k + outline.length - 1) % outline.length] ?? p;
    const after = outline[(k + 1) % outline.length] ?? p;
    const n1 = normal(before, p);
    const n2 = normal(p, after);
    const bisector = { x: n1.x + n2.x, y: n1.y + n2.y };
    const length = Math.hypot(bisector.x, bisector.y);
    if (length < 1e-9) {
      return { x: p.x + n1.x * out, y: p.y + n1.y * out };
    }
    const unit = { x: bisector.x / length, y: bisector.y / length };
    const reach = Math.min(1 / Math.max(unit.x * n1.x + unit.y * n1.y, 1e-9), MITRE_LIMIT);
    return { x: p.x + unit.x * reach * out, y: p.y + unit.y * reach * out };
  });
}

/** The unit normal to the left of `from → to`, y down: (dy, -dx). */
function normal(from: Vec2, to: Vec2): Vec2 {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: dy / length, y: -dx / length };
}

/** The four bands round a `width` × `height` map out to `OUTSIDE_MARGIN`, which no light map covers. */
export function outsideFrame(
  width: number,
  height: number,
): readonly {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}[] {
  const m = OUTSIDE_MARGIN;
  return [
    { x: -m, y: -m, width: width + 2 * m, height: m },
    { x: -m, y: height, width: width + 2 * m, height: m },
    { x: -m, y: 0, width: m, height },
    { x: width, y: 0, width: m, height },
  ];
}

/** The side of a cell `outsideCover` splits a map into: a box under the floor costs little. */
export const OUTSIDE_CELL = 64;
/** How far inside the outline a cell must be to count as under the floor: past its smoothed edge. */
const UNDER_FLOOR_MARGIN = 2;

/**
 * Where the land outside `outline` shows within the `width` × `height`
 * map (#3162): the cells of the map not wholly under the floor, merged
 * into boxes, so the outside costs a frame only the pixels it can show.
 * A cell in doubt is drawn, under the floor, never left a hole.
 */
export function outsideCover(
  outline: readonly Vec2[],
  width: number,
  height: number,
): readonly CellBox[] {
  return coverBoxes(
    width,
    height,
    OUTSIDE_CELL,
    (box) => !boxUnder(outline, box, UNDER_FLOOR_MARGIN),
  );
}
