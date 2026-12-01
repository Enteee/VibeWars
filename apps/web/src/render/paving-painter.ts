import { pointInPolygon, type Vec2 } from "@vibewars/game-core";
import { roughenPolygon } from "@vibewars/game-maps/roughen";
import type { MapData, MapPaving } from "@vibewars/game-maps/schema";

import { type PavingLookColours, type StonePavingLook, shade } from "./arena-palette.js";
import { shapeOutline } from "./layer-surfaces.js";

/**
 * A road, a square or a worn track (#3210), as the draw commands that
 * paint it: no Phaser here, so it can be tested in Node. The scene bakes
 * them into one texture per paving when the map changes, never per frame.
 * The pattern is seeded from the paving's id, so it is the same on every
 * reload and every peer. A cobble or a flagstone is the biome's baked
 * stone (#4310), filled with its tile's pattern.
 */

export type PavingCommand =
  | {
      readonly kind: "fill";
      readonly colour: number;
      readonly alpha: number;
      readonly points: readonly Vec2[];
    }
  | {
      readonly kind: "stroke";
      readonly colour: number;
      readonly alpha: number;
      readonly width: number;
      readonly points: readonly Vec2[];
    }
  | { readonly kind: "stone"; readonly points: readonly Vec2[] };

export interface PavingDrawing {
  /** The world rectangle the commands draw in: the area and its soft edge. */
  readonly bounds: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  /** The paving's outline, corner by corner. */
  readonly outline: readonly Vec2[];
  /** The stones, slabs and pebbles, each a closed outline drawn by a `fill`. */
  readonly stones: readonly (readonly Vec2[])[];
  /** The few come loose over its edge (#4304), drawn as its stones are. */
  readonly loose: readonly (readonly Vec2[])[];
  readonly commands: readonly PavingCommand[];
}

/** How far a soft edge reaches past the outline, in world units. */
export const PAVING_EDGE = 4;
/** The most stones one paving lays: a larger area lays larger ones. */
export const MAX_PAVING_STONES = 3000;

/** A cobble's cell, in world units: small stones in staggered rows. */
const COBBLE = { width: 12, height: 9 };
/** A flagstone's cell: large slabs. */
const FLAGSTONE = { width: 38, height: 28 };
/** World units of track per pebble. */
const DIRT_PEBBLE_AREA = 700;

/** A 32-bit seed for `id` (FNV-1a): the same on every peer. */
export function pavingSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

/** A paving laid in stones, slabs or pebbles: every look but lava (#3245). */
export type StonePaving = MapPaving & { readonly look: StonePavingLook };

/** Whether `paving` is laid in stones, rather than painted as lava. */
export function isStonePaving(paving: MapPaving): paving is StonePaving {
  return paving.look !== "lava";
}

/**
 * `map`'s pavings, each laid in stones roughened with the study's paving
 * numbers (#4304, `ROUGHEN.paving`): a ragged bed, not a ruled one. Paving
 * is render-only, so this runs when the map loads and is never stored. A
 * paving keeps meeting the pavings it met, and one the roughening cannot
 * fit stays as authored. Lava is a molten zone's ground and keeps its
 * zone's shape.
 */
export function roughPavings(
  map: Pick<MapData, "id" | "width" | "height">,
  pavings: readonly MapPaving[],
): readonly MapPaving[] {
  const outlines = pavings.map((paving) => shapeOutline(paving.area));
  return pavings.map((paving, at) => {
    const outline = outlines[at];
    if (!isStonePaving(paving) || outline === undefined) {
      return paving;
    }
    const others = outlines.filter((_, k) => k !== at);
    const sameLayer = outlines.filter((_, k) => k !== at && pavings[k]?.layer === paving.layer);
    const rough = roughenPolygon(outline, {
      mapId: map.id,
      elementId: paving.id,
      kind: "paving",
      keepOut: [],
      pinned: others,
      siblings: sameLayer,
      within: { width: map.width, height: map.height },
    });
    return rough === undefined
      ? paving
      : { ...paving, area: { kind: "polygon", points: rough.points } };
  });
}

/** `paving`'s draw commands, in `colours`. */
export function pavingDrawing(paving: StonePaving, colours: PavingLookColours): PavingDrawing {
  const outline = shapeOutline(paving.area);
  const xs = outline.map((corner) => corner.x);
  const ys = outline.map((corner) => corner.y);
  const area = {
    x: Math.min(...xs),
    y: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
  const random = seeded(pavingSeed(paving.id));
  const stones = LAY[paving.look](outline, area, random);
  const loose = looseStones(outline, random);
  const commands: PavingCommand[] = [];
  const fill = (colour: number, alpha: number, points: readonly Vec2[]): void => {
    commands.push({ kind: "fill", colour, alpha, points });
  };
  const stroke = (colour: number, alpha: number, width: number): void => {
    commands.push({ kind: "stroke", colour, alpha, width, points: outline });
  };
  if (paving.look === "dirt") {
    // Feathered: the track fades into the ground round it.
    stroke(colours.bed, 0.2, PAVING_EDGE * 2);
    stroke(colours.bed, 0.45, PAVING_EDGE);
    fill(colours.bed, 0.85, outline);
    for (const patch of worn(outline, area, random)) {
      fill(colours.light, 0.18, patch);
    }
  } else {
    fill(colours.bed, 1, outline);
  }
  const lay = (stone: readonly Vec2[]): void => {
    const darker = random() * 0.18;
    fill(
      colours.rim,
      0.6,
      stone.map((corner) => ({ x: corner.x + 0.8, y: corner.y + 1 })),
    );
    if (paving.look === "dirt") {
      fill(shade(colours.stone, darker), 1, stone);
    } else {
      // Each stone a shade off the next, as `shade` darkens a flat one.
      commands.push({ kind: "stone", points: stone });
      fill(0x000000, darker, stone);
    }
    fill(colours.light, 0.35, shrunk(stone, 0.55, { x: -0.6, y: -0.8 }));
  };
  stones.forEach(lay);
  if (paving.look !== "dirt") {
    // A darker rim, so a road is laid in the ground, not pasted on it.
    stroke(colours.rim, 0.55, 2);
  }
  // The loose ones last, over the bed's edge: the road frays into the ground (#4304).
  loose.forEach(lay);
  return {
    bounds: {
      x: area.x - PAVING_EDGE,
      y: area.y - PAVING_EDGE,
      width: area.width + PAVING_EDGE * 2,
      height: area.height + PAVING_EDGE * 2,
    },
    outline,
    stones,
    loose,
    commands,
  };
}

interface Area {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
type Random = () => number;

/** Each look's stones: closed outlines wholly inside the paving's outline. */
const LAY: Record<
  StonePavingLook,
  (outline: readonly Vec2[], area: Area, random: Random) => (readonly Vec2[])[]
> = {
  cobbles: (outline, area, random) =>
    rows(outline, area, COBBLE, random, (cell) =>
      rounded(inset(cell, 1 + random() * 0.8, 0.8 + random() * 0.6), 2),
    ),
  flagstones: (outline, area, random) =>
    rows(outline, area, FLAGSTONE, random, (cell) => {
      // Each corner pulled in its own way, so the mortar lines wander.
      const m = (): number => 1.2 + random() * 3;
      return [
        { x: cell.x + m(), y: cell.y + m() },
        { x: cell.x + cell.width - m(), y: cell.y + m() },
        { x: cell.x + cell.width - m(), y: cell.y + cell.height - m() },
        { x: cell.x + m(), y: cell.y + cell.height - m() },
      ];
    }),
  dirt: (outline, area, random) => {
    const count = Math.min(
      MAX_PAVING_STONES,
      Math.round((area.width * area.height) / DIRT_PEBBLE_AREA),
    );
    const pebbles: (readonly Vec2[])[] = [];
    for (let k = 0; k < count; k += 1) {
      const size = 1.5 + random() * 2.5;
      const centre = { x: area.x + random() * area.width, y: area.y + random() * area.height };
      const pebble = rounded(
        { x: centre.x - size, y: centre.y - size * 0.7, width: size * 2, height: size * 1.4 },
        size * 0.5,
      );
      if (inside(pebble, outline)) {
        pebbles.push(pebble);
      }
    }
    return pebbles;
  },
};

/**
 * Cells of `cell`'s size in rows across `area`, each row shifted half a
 * cell from the last, made into stones by `stone` and cut to `outline`
 * at its edge. A larger area lays larger cells.
 */
function rows(
  outline: readonly Vec2[],
  area: Area,
  cell: { readonly width: number; readonly height: number },
  random: Random,
  stone: (cell: Area) => readonly Vec2[],
): (readonly Vec2[])[] {
  // Planned for a fifth fewer than the most, as staggered rows and short
  // stones lay a few more cells than the area holds.
  const grow = Math.max(
    1,
    Math.sqrt((area.width * area.height) / (cell.width * cell.height) / (MAX_PAVING_STONES * 0.8)),
  );
  const width = cell.width * grow;
  const height = cell.height * grow;
  const stones: (readonly Vec2[])[] = [];
  for (let row = 0; area.y + row * height < area.y + area.height; row += 1) {
    const shift = row % 2 === 0 ? 0 : -width / 2;
    for (let x = area.x + shift; x < area.x + area.width; x += width) {
      // Stones are not all one length.
      const length = width * (0.8 + random() * 0.4);
      const laid = stone({ x, y: area.y + row * height, width: length, height });
      const kept = cut(laid, outline);
      if (kept !== undefined) {
        stones.push(kept);
      }
      x += length - width;
    }
  }
  return stones;
}

/** World units of a paving's edge per loose stone: a few, never a border. */
const LOOSE_STONE_SPACING = 60;

/**
 * A few small stones astride `outline` (#4304), come loose from the bed:
 * reaching under `PAVING_EDGE` past it, so inside the drawing's bounds.
 */
function looseStones(outline: readonly Vec2[], random: Random): (readonly Vec2[])[] {
  const stones: (readonly Vec2[])[] = [];
  outline.forEach((a, at) => {
    const b = outline[(at + 1) % outline.length] ?? a;
    if (random() >= Math.hypot(b.x - a.x, b.y - a.y) / LOOSE_STONE_SPACING) {
      return;
    }
    const along = random();
    const size = 1.5 + random() * 1.5;
    const centre = { x: a.x + (b.x - a.x) * along, y: a.y + (b.y - a.y) * along };
    stones.push(
      rounded(
        { x: centre.x - size, y: centre.y - size * 0.75, width: size * 2, height: size * 1.5 },
        size * 0.5,
      ),
    );
  });
  return stones;
}

/** A few lighter worn patches along a dirt track. */
function worn(outline: readonly Vec2[], area: Area, random: Random): (readonly Vec2[])[] {
  const count = Math.min(24, Math.round((area.width * area.height) / 20000) + 1);
  const patches: (readonly Vec2[])[] = [];
  for (let k = 0; k < count; k += 1) {
    const w = 10 + random() * 30;
    const h = 6 + random() * 14;
    const patch = rounded(
      {
        x: area.x + random() * (area.width - w),
        y: area.y + random() * (area.height - h),
        width: w,
        height: h,
      },
      Math.min(w, h) / 2,
    );
    if (inside(patch, outline)) {
      patches.push(patch);
    }
  }
  return patches;
}

function inset(cell: Area, x: number, y: number): Area {
  return { x: cell.x + x, y: cell.y + y, width: cell.width - x * 2, height: cell.height - y * 2 };
}

/** `box` with its corners cut by `corner`: an octagon, which reads as a rounded stone. */
function rounded(box: Area, corner: number): readonly Vec2[] {
  const c = Math.min(corner, box.width / 2, box.height / 2);
  const right = box.x + box.width;
  const bottom = box.y + box.height;
  return [
    { x: box.x + c, y: box.y },
    { x: right - c, y: box.y },
    { x: right, y: box.y + c },
    { x: right, y: bottom - c },
    { x: right - c, y: bottom },
    { x: box.x + c, y: bottom },
    { x: box.x, y: bottom - c },
    { x: box.x, y: box.y + c },
  ];
}

/** `stone` scaled by `share` about its centre, then moved by `offset`: its lit top. */
function shrunk(stone: readonly Vec2[], share: number, offset: Vec2): readonly Vec2[] {
  const centre = {
    x: stone.reduce((sum, corner) => sum + corner.x, 0) / stone.length,
    y: stone.reduce((sum, corner) => sum + corner.y, 0) / stone.length,
  };
  return stone.map((corner) => ({
    x: centre.x + (corner.x - centre.x) * share + offset.x,
    y: centre.y + (corner.y - centre.y) * share + offset.y,
  }));
}

function inside(stone: readonly Vec2[], outline: readonly Vec2[]): boolean {
  return stone.every((corner) => pointInPolygon(corner, outline));
}

/** A stream of numbers from 0 to 1, the same for the same `seed` on every engine (mulberry32). */
function seeded(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The few canvas calls a paving's texture needs. */
export type PavingCanvas = Pick<
  CanvasRenderingContext2D,
  | "setTransform"
  | "clearRect"
  | "beginPath"
  | "moveTo"
  | "lineTo"
  | "closePath"
  | "fill"
  | "stroke"
  | "fillStyle"
  | "strokeStyle"
  | "lineWidth"
  | "lineJoin"
  | "globalAlpha"
>;

/** What a paving's stones are filled with: its biome's top tile as a pattern in world units. */
export type PavingStone = CanvasRenderingContext2D["fillStyle"];

/** Pixels per world unit of a paving's texture at most, however small the map's pavings are. */
export const PAVING_TEXTURE_SCALE = 2;
/** The longest side of one paving's texture. */
export const PAVING_TEXTURE_MAX_SIDE = 2048;
/** The pixels of all of a map's paving textures together: 32 MiB on the GPU. */
export const PAVING_TEXTURE_BUDGET = 8 * 1024 * 1024;

/** A paving's texture: its size in pixels, at `scale` pixels per world unit. */
export interface PavingTextureSize {
  readonly scale: number;
  readonly width: number;
  readonly height: number;
}

/**
 * The textures for a map's pavings, given their bounds: one scale for
 * all of them, so together they stay under `PAVING_TEXTURE_BUDGET`, and
 * each side under `PAVING_TEXTURE_MAX_SIDE`. Sides round down, so no
 * texture holds more than its share; the sliver lost lies inside the
 * paving's soft edge.
 */
export function pavingTextureSizes(
  bounds: readonly { readonly width: number; readonly height: number }[],
): PavingTextureSize[] {
  const area = bounds.reduce((sum, { width, height }) => sum + width * height, 0);
  const shared = Math.min(
    PAVING_TEXTURE_SCALE,
    Math.sqrt(PAVING_TEXTURE_BUDGET / Math.max(1, area)),
  );
  return bounds.map(({ width, height }) => {
    const scale = Math.min(shared, PAVING_TEXTURE_MAX_SIDE / Math.max(1, width, height));
    return {
      scale,
      width: Math.max(1, Math.floor(width * scale)),
      height: Math.max(1, Math.floor(height * scale)),
    };
  });
}

/**
 * `drawing` painted onto a canvas of its bounds at `scale` pixels per
 * world unit, with the pieces over tunnels (#3272) cut out: they draw on
 * their own. The `holes` stairs go down by (#3329) are cut out too.
 */
export function paintPaving(
  context: PavingCanvas,
  drawing: PavingDrawing,
  stone: PavingStone,
  scale: number,
  pieces: readonly PavingTunnelPiece[],
  holes: readonly PavingPixels[],
): void {
  paintCommands(context, drawing, stone, scale, { left: 0, top: 0 });
  context.setTransform(1, 0, 0, 1, 0, 0);
  for (const pixels of [...pieces.map((piece) => piece.pixels), ...holes]) {
    context.clearRect(pixels.left, pixels.top, pixels.width, pixels.height);
  }
}

/** A rectangle of a paving's texture, in whole pixels. */
export interface PavingPixels {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/**
 * A part of a paving over a tunnel (#3272), drawn on its own so it can
 * fade with that tunnel's cover: `pixels` is its rectangle on the
 * paving's texture, and the paving's own texture has it cut out.
 */
export interface PavingTunnelPiece {
  /** The tunnel's index in the map's `tunnels`. */
  readonly tunnel: number;
  /** Its rectangle in the paving's texture, whole pixels, so the piece and the hole meet exactly. */
  readonly pixels: PavingPixels;
}

/**
 * The pieces of a paving on `layer` that lie over the tunnel covers
 * `covers` (#3272): one per cover its texture overlaps on the cover's
 * layer or above it, so paving raised on a deck over a tunnel fades too
 * (#3406), the overlap rounded to the texture's pixels. A paving drawn
 * `lift` up has each cover reach `lift` further south, as decks do
 * (`liftedCovers`, #3352): its rows that far south draw over the tunnel.
 * A cover on a higher layer, or one that misses the paving, makes none.
 */
export function pavingTunnelPieces(
  drawing: PavingDrawing,
  layer: number,
  lift: number,
  size: PavingTextureSize,
  covers: readonly {
    readonly tunnel: number;
    readonly layer: number;
    readonly outline: readonly Vec2[];
  }[],
): PavingTunnelPiece[] {
  return covers
    .filter((cover) => layer >= cover.layer)
    .flatMap((cover) =>
      pavingPixelsOver(drawing, size, cover, lift).map((pixels) => ({
        tunnel: cover.tunnel,
        pixels,
      })),
    );
}

/**
 * The rectangles of a paving on `layer`'s texture over the `holes` stairs
 * cut in the ground (#3329), rounded as `pavingTunnelPieces` rounds.
 */
export function pavingHoles(
  drawing: PavingDrawing,
  layer: number,
  size: PavingTextureSize,
  holes: readonly { readonly layer: number; readonly outline: readonly Vec2[] }[],
): PavingPixels[] {
  return holes
    .filter((hole) => hole.layer === layer)
    .flatMap((hole) => pavingPixelsOver(drawing, size, hole, 0));
}

/** The whole pixels of the texture `area`, its bottom `lift` further south, overlaps: none off it. */
function pavingPixelsOver(
  drawing: PavingDrawing,
  size: PavingTextureSize,
  area: { readonly outline: readonly Vec2[] },
  lift: number,
): PavingPixels[] {
  if (area.outline.length === 0) {
    return [];
  }
  const { x, y } = drawing.bounds;
  const { scale, width, height } = size;
  const xs = area.outline.map((corner) => corner.x);
  const ys = area.outline.map((corner) => corner.y);
  const pixel = (world: number, origin: number, most: number): number =>
    Math.min(most, Math.max(0, Math.round((world - origin) * scale)));
  const left = pixel(Math.min(...xs), x, width);
  const right = pixel(Math.max(...xs), x, width);
  const top = pixel(Math.min(...ys), y, height);
  const bottom = pixel(Math.max(...ys) + lift, y, height);
  return right <= left || bottom <= top
    ? []
    : [{ left, top, width: right - left, height: bottom - top }];
}

/** `piece` of `drawing` painted onto a canvas of its own size, pixel for pixel as the paving's. */
export function paintPavingPiece(
  context: PavingCanvas,
  drawing: PavingDrawing,
  stone: PavingStone,
  scale: number,
  piece: PavingTunnelPiece,
): void {
  paintCommands(context, drawing, stone, scale, piece.pixels);
}

/**
 * `drawing`'s commands at `scale`, the texture's pixel `origin` at the
 * canvas's corner, its stones in `stone`.
 */
function paintCommands(
  context: PavingCanvas,
  drawing: PavingDrawing,
  stone: PavingStone,
  scale: number,
  origin: { readonly left: number; readonly top: number },
): void {
  const { x, y } = drawing.bounds;
  context.setTransform(scale, 0, 0, scale, -x * scale - origin.left, -y * scale - origin.top);
  context.lineJoin = "round";
  for (const command of drawing.commands) {
    const [first, ...rest] = command.points;
    if (first === undefined) {
      continue;
    }
    context.beginPath();
    context.moveTo(first.x, first.y);
    for (const corner of rest) {
      context.lineTo(corner.x, corner.y);
    }
    context.closePath();
    if (command.kind === "stone") {
      context.globalAlpha = 1;
      context.fillStyle = stone;
      context.fill();
      continue;
    }
    const colour = `#${command.colour.toString(16).padStart(6, "0")}`;
    context.globalAlpha = command.alpha;
    if (command.kind === "fill") {
      context.fillStyle = colour;
      context.fill();
    } else {
      context.strokeStyle = colour;
      context.lineWidth = command.width;
      context.stroke();
    }
  }
  context.globalAlpha = 1;
}

/** The least share of a stone cut at the edge that is still laid: no slivers. */
const LEAST_CUT_SHARE = 0.35;

/**
 * `stone` as laid in `outline`: whole inside it, cut along its edge as a
 * kerb cuts a road's last stones, or `undefined` if too little is left.
 */
function cut(stone: readonly Vec2[], outline: readonly Vec2[]): readonly Vec2[] | undefined {
  if (inside(stone, outline)) {
    return stone;
  }
  // The outline clipped by the stone, which is convex: the part of the
  // stone inside the outline, whatever the outline's shape.
  const sign = Math.sign(signedArea(stone));
  let kept: readonly Vec2[] = outline;
  stone.forEach((a, index) => {
    const b = stone[(index + 1) % stone.length] ?? a;
    const side = (p: Vec2): number =>
      sign * ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
    const next: Vec2[] = [];
    kept.forEach((p, at) => {
      const q = kept[(at + 1) % kept.length] ?? p;
      const sp = side(p);
      const sq = side(q);
      if (sp >= 0) {
        next.push(p);
      }
      if (sp >= 0 !== sq >= 0) {
        const t = sp / (sp - sq);
        next.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
      }
    });
    kept = next;
  });
  return kept.length >= 3 &&
    Math.abs(signedArea(kept)) >= Math.abs(signedArea(stone)) * LEAST_CUT_SHARE
    ? kept
    : undefined;
}

/** The shoelace area of `outline`, signed by its winding. */
function signedArea(outline: readonly Vec2[]): number {
  let sum = 0;
  outline.forEach((p, index) => {
    const q = outline[(index + 1) % outline.length] ?? p;
    sum += p.x * q.y - q.x * p.y;
  });
  return sum / 2;
}
