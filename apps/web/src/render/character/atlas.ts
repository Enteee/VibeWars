import { EMBLEM_GRID, type Height } from "@vibewars/game-protocol";

import { VIEW_SQUASH, project } from "../camera.js";
import { capeOver } from "../cape-motion.js";
import { emblemFrameShape, emblemRects } from "../cape-shape.js";
import { HEIGHT_SCALE } from "../figure-body.js";
import {
  CAPE_STATES,
  EMBLEM_AWAY,
  LYING_PIVOT,
  STACK_STEP,
  bucketFacing,
  type CapeState,
} from "../sprite-stack.js";
import type { Bounds } from "../vector/path.js";
import { posedAnchors, turned, type AnchorId } from "./anchors.js";
import { assemble, type DrawList } from "./assemble.js";
import { EMBLEM_FIELD } from "./components/garments.js";
import type { CharacterBounds, CharacterDefinition } from "./definition.js";
import { groupsBounds } from "./geometry.js";
import { shadowsOf, type ShapeShadows } from "./shadows.js";
import {
  OUTLINE_PX,
  drawCharacter,
  eraseCharacter,
  type VectorContext,
  type VectorPlacement,
  type VectorTones,
} from "./vector-render.js";

/**
 * How the stacker's atlas bakes a character definition (#4918, epic
 * #4910 Phase 4): which of its directions a heading bucket shows, and
 * its body, lying and cape frames, each drawn by `vector-render.ts` into
 * the frame the atlas gives it. The atlas keeps its frame names, rows
 * and mirroring; only the image in a frame is the new pipeline's.
 */

/** A point on a frame, px, relative to the centre of the feet. */
export interface FramePoint {
  readonly x: number;
  readonly y: number;
}

/**
 * The direction a stacker heading `bucket` shows, and whether mirrored:
 * the definition turns from the front (0°) round to the rear (180°)
 * facing screen right, so a bucket facing left of the screen is its
 * mirror image. A bucket straight up or down the screen is not mirrored.
 */
export function characterView(
  definition: CharacterDefinition,
  bucket: number,
): { readonly direction: string; readonly mirrored: boolean } {
  const facing = bucketFacing(bucket);
  // The world's y runs down the screen, towards the camera.
  const across = Math.cos(facing);
  const towards = Math.sin(facing);
  const heading = (Math.atan2(Math.abs(across), towards) * 180) / Math.PI;
  let nearest = definition.directions[0];
  for (const direction of definition.directions) {
    if (Math.abs(direction.heading - heading) < Math.abs((nearest?.heading ?? 0) - heading)) {
      nearest = direction;
    }
  }
  if (nearest === undefined) {
    throw new Error(`character "${definition.id}" has no directions`);
  }
  return { direction: nearest.id, mirrored: across < -1e-9 };
}

/**
 * The definition's tones, its side's `team` colour as `colour`, a worn
 * cape's `trim` (#5121), the cloth's own colour on a cape with none, and
 * a secondary profession's `accent` (`SECONDARY_ACCENTS`, #4919) over its
 * own accent tone when it has a secondary.
 */
export function characterTones(
  definition: CharacterDefinition,
  colour: number,
  accent?: number,
  trim: number = colour,
): VectorTones {
  return {
    ...definition.palette,
    team: hex(colour),
    trim: hex(trim),
    ...(accent === undefined ? {} : { accent: hex(accent) }),
  };
}

/**
 * A creature definition's tones (#5191): it wears no side's colour, so
 * its `team` and `trim` tones are its own `cloth`.
 */
export function creatureTones(definition: CharacterDefinition): VectorTones {
  const { cloth } = definition.palette;
  return { ...definition.palette, team: cloth, trim: cloth };
}

/** `colour` as a CSS hex colour. */
function hex(colour: number): string {
  return `#${colour.toString(16).padStart(6, "0")}`;
}

/** The ids of the definition's components in its `cape` slot. */
function capeIds(definition: CharacterDefinition): ReadonlySet<string> {
  return new Set(definition.components.filter((c) => c.slot === "cape").map((c) => c.id));
}

/**
 * What `bucket` shows in `pose` and cape `state`, and whether it is drawn
 * mirrored; the corners of the cape's `EMBLEM_FIELD` as the cape moved
 * it, unmirrored, or `undefined` where the cape's back does not show
 * (#5121). The field is taken out of the groups: it is never drawn.
 */
function viewed(
  definition: CharacterDefinition,
  bucket: number,
  pose: string,
  state: CapeState,
): {
  readonly groups: DrawList;
  readonly mirror: boolean;
  readonly heading: number;
  readonly field: readonly FramePoint[] | undefined;
} {
  const view = characterView(definition, bucket);
  let field: FramePoint[] | undefined;
  const groups = assemble(definition, view.direction, pose, state).map((group) => {
    const shown = group.shapes.filter((shape) => shape.id !== EMBLEM_FIELD);
    if (shown.length === group.shapes.length) {
      return group;
    }
    const corners = group.shapes.find((shape) => shape.id === EMBLEM_FIELD)?.path ?? [];
    field = corners.flatMap((c) =>
      c.op === "move" || c.op === "line" ? [{ x: c.x, y: c.y }] : [],
    );
    return { ...group, shapes: shown };
  });
  const heading = definition.directions.find((d) => d.id === view.direction)?.heading ?? 0;
  return { groups, mirror: view.mirrored, heading, field };
}

/** `b` seen in a mirror about the feet, or as it is. */
function mirroredBounds(b: Bounds, mirror: boolean): Bounds {
  return mirror ? { ...b, minX: -b.maxX, maxX: -b.minX } : b;
}

/**
 * `draw` mirrored about the line down the canvas at `x`, or as it is:
 * the whole image, light and all, so a mirrored frame is the frame it
 * mirrors flipped, as the atlas flips one in a match.
 */
function inMirror(context: VectorContext, x: number, mirror: boolean, draw: () => void): void {
  if (!mirror) {
    draw();
    return;
  }
  context.save();
  context.translate(x, 0);
  context.scale(-1, 1);
  context.translate(-x, 0);
  draw();
  context.restore();
}

/**
 * The centre of the feet at `x`, `y`, `scale` px per character unit,
 * clipped to the frame `frame` puts round them.
 */
function placement(
  x: number,
  y: number,
  frame: CharacterBounds,
  scale: number,
): Parameters<typeof drawCharacter>[3] {
  return {
    feetX: x,
    feetY: y,
    scale,
    frame: { x: x - frame.feetX, y: y - frame.feetY, width: frame.width, height: frame.height },
  };
}

/** What `characterLayers` returns. */
export interface CharacterLayers {
  readonly body: DrawList;
  readonly bodyShadows: readonly (readonly ShapeShadows[])[];
  readonly cape: DrawList;
  readonly capeShadows: readonly (readonly ShapeShadows[])[];
  readonly over: DrawList;
  readonly mirror: boolean;
  /** The heading of the direction drawn, degrees. */
  readonly heading: number;
  /** The corners of the cape's emblem field, unmirrored, or `undefined` (`viewed`). */
  readonly emblemField: readonly FramePoint[] | undefined;
}

const LAYERS = new WeakMap<CharacterDefinition, Map<string, CharacterLayers>>();

/**
 * What `bucket` shows in `pose` and cape `state`, split as the atlas
 * bakes it: the figure without its cape, the cape, and the parts of the
 * figure the assembly lays over the cape in this direction, which the
 * cape frame leaves a hole for. The shadows the whole assembly casts on
 * the figure's and the cape's shapes, so neither layer loses those the
 * other casts on it. Whether it is drawn mirrored. Kept per definition,
 * bucket, pose and state (#5067): geometry only, the same for every look
 * of a profession, so both teams and every cape reuse it. An unarmed
 * look's definition is its own (`unarmedCharacter`), and the bucket
 * says whether it is mirrored.
 */
export function characterLayers(
  definition: CharacterDefinition,
  bucket: number,
  pose: string,
  state: CapeState,
): CharacterLayers {
  let known = LAYERS.get(definition);
  if (known === undefined) {
    known = new Map();
    LAYERS.set(definition, known);
  }
  const key = `${String(bucket)}|${pose}|${state}`;
  const cached = known.get(key);
  if (cached !== undefined) {
    return cached;
  }
  const ids = capeIds(definition);
  const { groups, mirror, heading, field } = viewed(definition, bucket, pose, state);
  const shadows = shadowsOf(groups);
  const first = groups.findIndex((g) => ids.has(g.id));
  const inCape = groups.map((g) => ids.has(g.id));
  const layers: CharacterLayers = {
    body: groups.filter((_, g) => inCape[g] === false),
    bodyShadows: shadows.filter((_, g) => inCape[g] === false),
    cape: groups.filter((_, g) => inCape[g] === true),
    capeShadows: shadows.filter((_, g) => inCape[g] === true),
    over: first < 0 ? [] : groups.slice(first + 1).filter((g) => !ids.has(g.id)),
    mirror,
    heading,
    emblemField: field,
  };
  known.set(key, layers);
  return layers;
}

/**
 * The figure at `bucket` in `pose`, its cape left out: that is its own
 * layer (`bakeCharacterCape`), as the stacker's is (#4312). Where the
 * scene lays the cape under it, its outline stops at the hanging cape.
 */
export function bakeCharacterBody(
  context: VectorContext,
  x: number,
  y: number,
  scale: number,
  definition: CharacterDefinition,
  bucket: number,
  pose: string,
  tones: VectorTones,
): void {
  const { body, bodyShadows, cape, mirror } = characterLayers(definition, bucket, pose, "hang");
  const under = capeOver(bucketFacing(bucket)) ? [] : cape;
  inMirror(context, x, mirror, () => {
    const at = placement(x, y, definition.bounds, scale);
    drawCharacter(context, body, tones, at, false, bodyShadows, under);
  });
}

/**
 * A creature's figure at `bucket` in `pose` (#5192), drawn in one piece
 * with the cape it wears in `state`: a creature's frame is its whole
 * figure, with no cape layer of its own for the scene to lay.
 */
export function bakeCharacterCreature(
  context: VectorContext,
  x: number,
  y: number,
  scale: number,
  definition: CharacterDefinition,
  bucket: number,
  pose: string,
  state: CapeState,
  tones: VectorTones,
): void {
  const { groups, mirror } = viewed(definition, bucket, pose, state);
  const at = placement(x, y, definition.bounds, scale);
  inMirror(context, x, mirror, () => {
    drawCharacter(context, groups, tones, at, false);
  });
  if (definition.alpha < 1) {
    fade(context, at.frame, definition.alpha);
  }
}

/**
 * What is drawn in `frame` laid down at `alpha` (#5194): every pixel of it
 * keeps that share of its own opacity, so a figure drawn opaque is
 * see-through as one body, its outline too, its overlapping parts never
 * doubling up. Nothing outside the frame changes.
 */
function fade(context: VectorContext, frame: VectorPlacement["frame"], alpha: number): void {
  context.save();
  context.beginPath();
  context.rect(frame.x, frame.y, frame.width, frame.height);
  context.clip();
  context.globalCompositeOperation = "destination-in";
  context.globalAlpha = alpha;
  context.fillStyle = "#000000";
  context.beginPath();
  context.rect(frame.x, frame.y, frame.width, frame.height);
  context.fill();
  context.restore();
}

/**
 * The cape at `bucket` in `state`, with a hole where the figure draws
 * over it: the scene lays the cape layer over the whole body facing
 * away, so the hood and its tail would vanish under it (#5010). The
 * figure and its cape laid together are the figure drawn in one piece:
 * laid over the figure, the cape's outline stops at it. Facing away, the
 * guild `emblem` it wears is on its back, never mirrored (#5121).
 */
export function bakeCharacterCape(
  context: VectorContext,
  x: number,
  y: number,
  frame: CharacterBounds,
  scale: number,
  definition: CharacterDefinition,
  bucket: number,
  state: CapeState,
  tones: VectorTones,
  emblem?: CapeEmblem,
): void {
  const { body, cape, capeShadows, over, mirror, heading, emblemField } = characterLayers(
    definition,
    bucket,
    "stand",
    state,
  );
  if (cape.length === 0) {
    return;
  }
  // Laid under the figure, the cape is all covered where the figure draws: nothing to cut.
  const laidOver = capeOver(bucketFacing(bucket));
  const at = placement(x, y, frame, scale);
  inMirror(context, x, mirror, () => {
    drawCharacter(context, cape, tones, at, false, capeShadows, laidOver ? body : []);
  });
  if (
    emblem !== undefined &&
    emblemField !== undefined &&
    Math.sin(bucketFacing(bucket)) <= -EMBLEM_AWAY
  ) {
    paintEmblem(context, at, emblemField, mirror, heading, emblem);
  }
  // The hole cuts the emblem too, as the figure would cover it.
  if (laidOver && over.length > 0) {
    inMirror(context, x, mirror, () => {
      eraseCharacter(context, over, at);
    });
  }
}

/** The guild emblem a worn cape has (#5121): its packed grid, its palette, the frame round it. */
export interface CapeEmblem {
  readonly emblem: string;
  readonly palette: readonly number[];
  readonly frame: { readonly colour: number; readonly studs: boolean } | undefined;
}

/**
 * `emblem` laid on the cape's emblem `field` at `at`, its frame round it:
 * the field's top left is the grid's on screen whether the cape is drawn
 * mirrored or not, so the emblem never reads reversed. On a direction
 * turned from straight away (`heading` short of 180) it is narrower
 * across, as it turns with the back (#5121).
 */
function paintEmblem(
  context: VectorContext,
  at: VectorPlacement,
  field: readonly FramePoint[],
  mirror: boolean,
  heading: number,
  emblem: CapeEmblem,
): void {
  const seen = field.map((p) => ({ x: mirror ? -p.x : p.x, y: p.y }));
  const [a, b, c, d] = [...seen].sort((p, q) => q.y - p.y);
  if (a === undefined || b === undefined || c === undefined || d === undefined) {
    return;
  }
  const middle = (a.x + b.x + c.x + d.x) / 4;
  const across = Math.abs(Math.cos((heading * Math.PI) / 180));
  const narrowed = (p: FramePoint): FramePoint => ({ x: middle + (p.x - middle) * across, y: p.y });
  const [topLeft, topRight] = (a.x <= b.x ? [a, b] : [b, a]).map(narrowed);
  const bottomLeft = narrowed(c.x <= d.x ? c : d);
  if (topLeft === undefined || topRight === undefined) {
    return;
  }
  // A point given in the grid's cells, column and row from its top left, px on the canvas.
  const place = (column: number, row: number): FramePoint => {
    const u = column / EMBLEM_GRID;
    const v = row / EMBLEM_GRID;
    return {
      x:
        at.feetX +
        (topLeft.x + (topRight.x - topLeft.x) * u + (bottomLeft.x - topLeft.x) * v) * at.scale,
      y:
        at.feetY -
        (topLeft.y + (topRight.y - topLeft.y) * u + (bottomLeft.y - topLeft.y) * v) * at.scale,
    };
  };
  const fill = (colour: number, corners: readonly FramePoint[]): void => {
    context.fillStyle = hex(colour);
    context.beginPath();
    corners.forEach((p, i) => {
      if (i === 0) {
        context.moveTo(p.x, p.y);
      } else {
        context.lineTo(p.x, p.y);
      }
    });
    context.closePath();
    context.fill();
  };
  context.save();
  context.globalAlpha = 1;
  for (const { pixel, left, top, right, bottom } of emblemRects(emblem.emblem)) {
    const colour = emblem.palette[pixel - 1];
    if (colour !== undefined) {
      fill(colour, [
        place(left, top),
        place(right, top),
        place(right, bottom),
        place(left, bottom),
      ]);
    }
  }
  if (emblem.frame !== undefined) {
    const half = EMBLEM_GRID / 2;
    const grid = { centre: { x: half, y: half }, turn: 0, size: EMBLEM_GRID };
    for (const quad of emblemFrameShape(grid, emblem.frame.studs)) {
      fill(
        emblem.frame.colour,
        quad.map((p) => place(p.x, p.y)),
      );
    }
  }
  context.restore();
}

/**
 * The figure at `bucket` standing, its cape in `state`, in one piece:
 * what `bakeCharacterBody` and `bakeCharacterCape` laid together, the
 * cape over or under as the scene lays it, must draw (#4918).
 */
export function bakeCharacterWhole(
  context: VectorContext,
  x: number,
  y: number,
  scale: number,
  definition: CharacterDefinition,
  bucket: number,
  state: CapeState,
  tones: VectorTones,
): void {
  const { groups, mirror } = viewed(definition, bucket, "stand", state);
  inMirror(context, x, mirror, () => {
    drawCharacter(context, groups, tones, placement(x, y, definition.bounds, scale), false);
  });
}

/**
 * Where the cape hangs from at `bucket` (#4312): the top of its middle,
 * hanging still, relative to the feet, px down the screen. What the
 * cape layer turns and stretches about.
 */
export function characterCapeAnchor(
  definition: CharacterDefinition,
  bucket: number,
  scale: number,
): FramePoint {
  const { cape, mirror } = characterLayers(definition, bucket, "stand", "hang");
  const b = mirroredBounds(groupsBounds(cape), mirror);
  if (!Number.isFinite(b.maxY)) {
    return { x: 0, y: 0 };
  }
  return { x: ((b.minX + b.maxX) / 2) * scale, y: -b.maxY * scale };
}

/**
 * The frame the cape bakes into at every one of `buckets` in every cape
 * state (#5088): the box round the cape alone, outline and all, centred
 * on the feet across, as a flipped frame mirrors about its middle. It
 * hangs from the shoulders, so most of the body's frame is no part of
 * it, as the stacker's cape row (`capeRow`) knows.
 */
export function characterCapeFrame(
  definition: CharacterDefinition,
  buckets: readonly number[],
  scale: number,
): CharacterBounds {
  let across = 0;
  let top = Infinity;
  let bottom = -Infinity;
  for (const bucket of buckets) {
    for (const state of CAPE_STATES) {
      const { cape, mirror } = characterLayers(definition, bucket, "stand", state);
      const b = mirroredBounds(groupsBounds(cape), mirror);
      if (Number.isFinite(b.maxY)) {
        across = Math.max(across, Math.abs(b.minX * scale), Math.abs(b.maxX * scale));
        // Up the figure is up the screen: its highest point is the frame's top.
        top = Math.min(top, -b.maxY * scale);
        bottom = Math.max(bottom, -b.minY * scale);
      }
    }
  }
  if (!Number.isFinite(top)) {
    throw new Error(`${definition.id} hangs no cape to frame`);
  }
  const pad = OUTLINE_PX + 1;
  const feetX = Math.ceil(across + pad);
  const feetY = Math.ceil(pad - top);
  return { width: 2 * feetX, height: Math.ceil(feetY + bottom + pad), feetX, feetY };
}

/**
 * Where the far end of what the figure holds in its main hand is at
 * `bucket` in `pose` (#4920), px from its feet, as `characterCapeAnchor`:
 * the highest point of its main weapon as baked, where a swing's ribbon
 * runs and a cast glows. `undefined` for a figure holding none.
 */
export function characterWeaponTip(
  definition: CharacterDefinition,
  bucket: number,
  pose: string,
  scale: number,
): FramePoint | undefined {
  const weapons = new Set(
    definition.components.filter((c) => c.slot === "main-weapon").map((c) => c.id),
  );
  const { body, mirror } = characterLayers(definition, bucket, pose, "hang");
  let tip: FramePoint | undefined;
  for (const group of body.filter((g) => weapons.has(g.id))) {
    for (const shape of group.shapes) {
      for (const c of shape.path) {
        if (c.op !== "close" && (tip === undefined || c.y > tip.y)) {
          tip = { x: c.x, y: c.y };
        }
      }
    }
  }
  return tip === undefined
    ? undefined
    : { x: (mirror ? -tip.x : tip.x) * scale, y: -tip.y * scale };
}

/**
 * Where a held item's grip is on a figure (#4919): screen offset from
 * the centre of its feet, body radii, y down the screen, as a held
 * sprite's; and whether it is nearer the camera than the body's middle.
 */
export interface CharacterGrip {
  readonly dx: number;
  readonly dy: number;
  readonly front: boolean;
}

/** The anchor each hand holds an item at: the main hand's grip, the off-hand's (#5035). */
const GRIP_ANCHORS: Readonly<Record<"r" | "l", AnchorId>> = { r: "weapon-grip", l: "offhand-grip" };

const GRIPS = new WeakMap<CharacterDefinition, Map<string, CharacterGrip>>();

/**
 * Where `hand` holds an item at `bucket` in `pose` (#4919): its anchor
 * posed, turned and projected as `assemble` places a component on it,
 * mirrored with the frame. A character unit is a body radius. Kept per
 * definition, bucket, pose and hand, so a frame allocates none.
 */
export function characterGrip(
  definition: CharacterDefinition,
  bucket: number,
  pose: string,
  hand: "r" | "l",
): CharacterGrip {
  let grips = GRIPS.get(definition);
  if (grips === undefined) {
    grips = new Map();
    GRIPS.set(definition, grips);
  }
  const key = `${String(bucket)}:${pose}:${hand}`;
  const known = grips.get(key);
  if (known !== undefined) {
    return known;
  }
  const view = characterView(definition, bucket);
  const direction = definition.directions.find((d) => d.id === view.direction);
  const posing = definition.poses.find((p) => p.id === pose);
  const anchor = GRIP_ANCHORS[hand];
  const at =
    direction === undefined || posing === undefined
      ? undefined
      : posedAnchors(
          definition.attachments,
          posing.directionalAnchors?.[direction.id] ?? posing.anchors ?? {},
        ).get(anchor);
  if (direction === undefined || at === undefined) {
    throw new Error(`character "${definition.id}" has no pose "${pose}" or anchor "${anchor}"`);
  }
  const body = turned(at, direction.heading);
  const point = project(body);
  const grip = {
    dx: view.mirrored ? -point.x : point.x,
    dy: -point.y,
    front: body.y > 0,
  };
  grips.set(key, grip);
  return grip;
}

/**
 * `sprites` held by a figure drawn by its `definition` (#4919): each at
 * its hand's grip on the figure at `bucket` in `pose`, over or under
 * it as that grip is, not where the stacker's arms would hold it.
 */
export function heldAtGrips<
  T extends {
    readonly hand: "r" | "l";
    readonly dx: number;
    readonly dy: number;
    readonly front: boolean;
  },
>(sprites: readonly T[], definition: CharacterDefinition, bucket: number, pose: string): T[] {
  return sprites.map((sprite) => ({
    ...sprite,
    ...characterGrip(definition, bucket, pose, sprite.hand),
  }));
}

const UNARMED = new WeakMap<CharacterDefinition, CharacterDefinition>();

/**
 * The definition without its `main-weapon` and `off-hand` components
 * (#4919, #5035): what a body holding anything but its signature loadout
 * bakes, its weapon and off-hand drawn apart as held items. One per
 * definition, so its rows bake once.
 */
export function unarmedCharacter(definition: CharacterDefinition): CharacterDefinition {
  let unarmed = UNARMED.get(definition);
  if (unarmed === undefined) {
    unarmed = {
      ...definition,
      components: definition.components.filter(
        (c) => c.slot !== "main-weapon" && c.slot !== "off-hand",
      ),
    };
    UNARMED.set(definition, unarmed);
  }
  return unarmed;
}

/**
 * Whether a figure of `definition` hangs its cape (#5089): a look that
 * wears a cape hangs the definition's, and one that wears none only a
 * costume cape (Q307).
 */
export function hangsCharacterCape(definition: CharacterDefinition, worn: boolean): boolean {
  return definition.components.some((c) => c.slot === "cape" && (worn || c.costume === true));
}

/**
 * Where a lying body's middle is, px from its feet, at `bucket` (#4286):
 * `LYING_PIVOT` stations behind them along its heading, as the scene
 * lays the lying frame (`lyingMiddle`).
 */
function lyingMiddle(bucket: number, height: Height, scale: number): FramePoint {
  const facing = bucketFacing(bucket);
  // A character unit is a body radius.
  const back = LYING_PIVOT * STACK_STEP * HEIGHT_SCALE[height] * scale;
  return { x: -Math.cos(facing) * back, y: -Math.sin(facing) * back * VIEW_SQUASH };
}

/**
 * The frame the figure lying on its back bakes into at every one of
 * `buckets`: its middle at the frame's centre (`feetX`, `feetY`), as the
 * scene lays it, big enough for every heading, outline and all.
 */
export function characterLyingFrame(
  definition: CharacterDefinition,
  buckets: readonly number[],
  height: Height,
  scale: number,
): CharacterBounds {
  let across = 0;
  let down = 0;
  for (const bucket of buckets) {
    const middle = lyingMiddle(bucket, height, scale);
    const { groups, mirror } = viewed(definition, bucket, "lying", "hang");
    const b = mirroredBounds(groupsBounds(groups), mirror);
    // The figure's box on screen, px from its middle.
    across = Math.max(
      across,
      Math.abs(b.minX * scale - middle.x),
      Math.abs(b.maxX * scale - middle.x),
    );
    down = Math.max(
      down,
      Math.abs(-b.maxY * scale - middle.y),
      Math.abs(-b.minY * scale - middle.y),
    );
  }
  const pad = OUTLINE_PX + 1;
  const feetX = Math.ceil(across + pad);
  const feetY = Math.ceil(down + pad);
  return { width: 2 * feetX, height: 2 * feetY, feetX, feetY };
}

/**
 * The figure lying on its back at `bucket`, its middle at `x`, `y` in
 * the frame `frame` (`characterLyingFrame`): its feet `LYING_PIVOT`
 * stations ahead of it.
 */
export function bakeCharacterLying(
  context: VectorContext,
  x: number,
  y: number,
  frame: CharacterBounds,
  scale: number,
  height: Height,
  definition: CharacterDefinition,
  bucket: number,
  tones: VectorTones,
): void {
  const middle = lyingMiddle(bucket, height, scale);
  const { groups, mirror } = viewed(definition, bucket, "lying", "hang");
  // Mirrored about the middle, the feet are drawn where the mirror puts them back.
  const feetX = mirror ? x + middle.x : x - middle.x;
  inMirror(context, x, mirror, () => {
    drawCharacter(
      context,
      groups,
      tones,
      {
        feetX,
        feetY: y - middle.y,
        scale,
        frame: { x: x - frame.feetX, y: y - frame.feetY, width: frame.width, height: frame.height },
      },
      false,
    );
  });
}
